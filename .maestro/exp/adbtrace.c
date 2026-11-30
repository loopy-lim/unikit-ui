#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <fcntl.h>
#include <execinfo.h>
#include <netinet/in.h>
#include <pthread.h>
#include <signal.h>
#include <stdatomic.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

#define RING 4096
#define MAX_FD 4096

enum { EV_SEND = 'S', EV_RECV = 'R', EV_ACC = 'A', EV_CLOSE = 'C', EV_SHUT = 'H' };

struct ev {
    uint64_t ns;
    int tid;
    int fd;
    int len;
    int ret;
    int err;
    char kind;
};

static struct ev ring[RING];
static atomic_ulong ring_i;
static int out_fd = -1;
static char exe_path[4096];
static int listen_port = 5557;
static _Atomic int tracked[MAX_FD];
static _Atomic int peer_port[MAX_FD];
static pthread_mutex_t write_mu = PTHREAD_MUTEX_INITIALIZER;

static ssize_t (*real_send)(int, const void *, size_t, int);
static ssize_t (*real_sendto)(int, const void *, size_t, int, const struct sockaddr *, socklen_t);
static ssize_t (*real_sendmsg)(int, const struct msghdr *, int);
static ssize_t (*real_recv)(int, void *, size_t, int);
static ssize_t (*real_recvfrom)(int, void *, size_t, int, struct sockaddr *, socklen_t *);
static ssize_t (*real_recvmsg)(int, struct msghdr *, int);
static int (*real_accept)(int, struct sockaddr *, socklen_t *);
static int (*real_accept4)(int, struct sockaddr *, socklen_t *, int);
static int (*real_close)(int);
static int (*real_shutdown)(int, int);

/* CI 실험용: 에뮬레이터(qemu-system-*) 프로세스에서만 동작한다. LD_PRELOAD는 같은 단계의
 * adb 클라이언트·node·jvm에도 상속되므로, 그 외 프로세스는 훅을 통과만 시킨다. */
static bool disabled;

static void init_once(void) {
    real_send = dlsym(RTLD_NEXT, "send");
    real_sendto = dlsym(RTLD_NEXT, "sendto");
    real_sendmsg = dlsym(RTLD_NEXT, "sendmsg");
    real_recv = dlsym(RTLD_NEXT, "recv");
    real_recvfrom = dlsym(RTLD_NEXT, "recvfrom");
    real_recvmsg = dlsym(RTLD_NEXT, "recvmsg");
    real_accept = dlsym(RTLD_NEXT, "accept");
    real_accept4 = dlsym(RTLD_NEXT, "accept4");
    real_close = dlsym(RTLD_NEXT, "close");
    real_shutdown = dlsym(RTLD_NEXT, "shutdown");
    ssize_t n = readlink("/proc/self/exe", exe_path, sizeof exe_path - 1);
    if (n > 0) {
        exe_path[n] = 0;
        const char *base = strrchr(exe_path, '/');
        base = base ? base + 1 : exe_path;
        disabled = strncmp(base, "qemu-system", 11) != 0;
    }
    if (disabled) return;
    const char *p = getenv("ADBTRACE_PORT");
    if (p) listen_port = atoi(p);
    const char *o = getenv("ADBTRACE_OUT");
    if (o) {
        out_fd = open(o, O_WRONLY | O_CREAT | O_APPEND, 0644);
        char errpath[4200];
        snprintf(errpath, sizeof errpath, "%s.stderr", o);
        int efd = open(errpath, O_WRONLY | O_CREAT | O_APPEND, 0644);
        if (efd >= 0) {
            dup2(efd, 1);
            dup2(efd, 2);
            if (efd > 2) real_close(efd);
        }
    }
}

static void init(void) {
    static pthread_once_t once = PTHREAD_ONCE_INIT;
    pthread_once(&once, init_once);
}

static uint64_t now_ns(void) {
    struct timespec ts;
    clock_gettime(CLOCK_REALTIME, &ts);
    return (uint64_t)ts.tv_sec * 1000000000ull + ts.tv_nsec;
}

static int tid(void) { return (int)syscall(SYS_gettid); }

static void emit(const char *fmt, ...) {
    if (out_fd < 0) return;
    char buf[4096];
    va_list ap;
    va_start(ap, fmt);
    int n = vsnprintf(buf, sizeof buf, fmt, ap);
    va_end(ap);
    if (n > 0) {
        pthread_mutex_lock(&write_mu);
        ssize_t r = write(out_fd, buf, (size_t)n);
        (void)r;
        pthread_mutex_unlock(&write_mu);
    }
}

static bool is_tracked(int fd) { return !disabled && fd >= 0 && fd < MAX_FD && atomic_load(&tracked[fd]); }

static void record(int fd, char kind, int len, int ret, int err) {
    unsigned long i = atomic_fetch_add(&ring_i, 1) % RING;
    ring[i].ns = now_ns();
    ring[i].tid = tid();
    ring[i].fd = fd;
    ring[i].len = len;
    ring[i].ret = ret;
    ring[i].err = err;
    ring[i].kind = kind;
}

static void dump_fd(int fd, const char *why) {
    void *bt[48];
    int n = backtrace(bt, 48);
    emit("\n=== pid %d tid %d %s fd=%d peer_port=%d (%d frames) ===\n", (int)getpid(), tid(), why, fd,
         atomic_load(&peer_port[fd]), n);
    unsigned long end = atomic_load(&ring_i);
    unsigned long start = end > RING ? end - RING : 0;
    int shown = 0;
    for (unsigned long k = end; k-- > start && shown < 60;) {
        unsigned long i = k % RING;
        if (ring[i].fd != fd || ring[i].kind == 0) continue;
        struct ev *e = &ring[i];
        time_t sec = (time_t)(e->ns / 1000000000ull);
        long ms = (long)(e->ns % 1000000000ull / 1000000);
        struct tm tm;
        gmtime_r(&sec, &tm);
        emit("  %02d:%02d:%02d.%03ld #%lu %c tid=%d len=%d ret=%d errno=%d(%s)\n", tm.tm_hour, tm.tm_min,
             tm.tm_sec, ms, k, e->kind, e->tid, e->len, e->ret, e->ret < 0 ? e->err : 0,
             e->ret < 0 ? strerror(e->err) : "-");
        shown++;
    }
    backtrace_symbols_fd(bt, n, out_fd);
    emit("\n");
}

static bool benign(int err) { return err == EAGAIN || err == EWOULDBLOCK || err == EINTR; }

static void note_io(int fd, char kind, int len, ssize_t ret) {
    int err = ret < 0 ? errno : 0;
    record(fd, kind, len, (int)ret, err);
    if (ret < 0 && !benign(err)) {
        emit("\n!!! pid %d IO ERROR on adb fd=%d kind=%c len=%d ret=%zd errno=%d(%s)\n", (int)getpid(), fd, kind,
             len, ret, err, strerror(err));
        dump_fd(fd, "IO-ERROR");
    }
}

static int local_port(int fd) {
    struct sockaddr_storage ss;
    socklen_t sl = sizeof ss;
    if (getsockname(fd, (struct sockaddr *)&ss, &sl) != 0) return -1;
    if (ss.ss_family == AF_INET) return ntohs(((struct sockaddr_in *)&ss)->sin_port);
    if (ss.ss_family == AF_INET6) return ntohs(((struct sockaddr_in6 *)&ss)->sin6_port);
    return -1;
}

static int remote_port(int fd) {
    struct sockaddr_storage ss;
    socklen_t sl = sizeof ss;
    if (getpeername(fd, (struct sockaddr *)&ss, &sl) != 0) return -1;
    if (ss.ss_family == AF_INET) return ntohs(((struct sockaddr_in *)&ss)->sin_port);
    if (ss.ss_family == AF_INET6) return ntohs(((struct sockaddr_in6 *)&ss)->sin6_port);
    return -1;
}

static void track_if_adb(int lfd, int newfd) {
    if (disabled || newfd < 0 || newfd >= MAX_FD) return;
    if (local_port(lfd) != listen_port) return;
    atomic_store(&tracked[newfd], 1);
    atomic_store(&peer_port[newfd], remote_port(newfd));
    record(newfd, EV_ACC, 0, 0, 0);
    emit("+++ pid %d tid %d ACCEPT adb fd=%d (listen %d) peer_port=%d\n", (int)getpid(), tid(), newfd,
         listen_port, remote_port(newfd));
}

int accept(int fd, struct sockaddr *addr, socklen_t *len) {
    init();
    int r = real_accept(fd, addr, len);
    track_if_adb(fd, r);
    return r;
}

int accept4(int fd, struct sockaddr *addr, socklen_t *len, int flags) {
    init();
    int r = real_accept4(fd, addr, len, flags);
    track_if_adb(fd, r);
    return r;
}

ssize_t send(int fd, const void *buf, size_t n, int flags) {
    init();
    ssize_t r = real_send(fd, buf, n, flags);
    if (is_tracked(fd)) note_io(fd, EV_SEND, (int)n, r);
    return r;
}

ssize_t sendto(int fd, const void *buf, size_t n, int flags, const struct sockaddr *a, socklen_t l) {
    init();
    ssize_t r = real_sendto(fd, buf, n, flags, a, l);
    if (is_tracked(fd)) note_io(fd, EV_SEND, (int)n, r);
    return r;
}

ssize_t sendmsg(int fd, const struct msghdr *m, int flags) {
    init();
    ssize_t r = real_sendmsg(fd, m, flags);
    if (is_tracked(fd)) note_io(fd, EV_SEND, -1, r);
    return r;
}

ssize_t recv(int fd, void *buf, size_t n, int flags) {
    init();
    ssize_t r = real_recv(fd, buf, n, flags);
    if (is_tracked(fd)) note_io(fd, EV_RECV, (int)n, r);
    return r;
}

ssize_t recvfrom(int fd, void *buf, size_t n, int flags, struct sockaddr *a, socklen_t *l) {
    init();
    ssize_t r = real_recvfrom(fd, buf, n, flags, a, l);
    if (is_tracked(fd)) note_io(fd, EV_RECV, (int)n, r);
    return r;
}

ssize_t recvmsg(int fd, struct msghdr *m, int flags) {
    init();
    ssize_t r = real_recvmsg(fd, m, flags);
    if (is_tracked(fd)) note_io(fd, EV_RECV, -1, r);
    return r;
}

int shutdown(int fd, int how) {
    init();
    int r = real_shutdown(fd, how);
    if (is_tracked(fd)) {
        record(fd, EV_SHUT, how, r, r < 0 ? errno : 0);
        emit("\n!!! pid %d SHUTDOWN adb fd=%d how=%d ret=%d\n", (int)getpid(), fd, how, r);
        dump_fd(fd, "SHUTDOWN");
    }
    return r;
}

int close(int fd) {
    init();
    bool t = is_tracked(fd);
    if (t) {
        record(fd, EV_CLOSE, 0, 0, 0);
        emit("\n!!! pid %d CLOSE adb fd=%d\n", (int)getpid(), fd);
        dump_fd(fd, "CLOSE");
        atomic_store(&tracked[fd], 0);
    }
    return real_close(fd);
}
