#!/bin/sh
# apps/expo 쇼케이스 E2E 스모크 러너 — android-emulator-runner의 script: 에서
# "sh .maestro/run-smoke.sh" 한 줄로 호출된다.
#
# 주의: 해당 액션은 script를 뉴라인 단위로 쪼개 각 줄을 sh -c 로 실행한다(공식
# 파서 — script-parser.ts). 여러 줄에 걸친 for 루프는 여기 두지 않으면 잘려서
# "Syntax error: end of file unexpected (expecting done)"로 죽는다(실행
# 45853306577에서 확인). 제어 흐름은 전부 이 파일 안에 둔다.
#
# 로컬 재현: 기기가 여러 대 붙은 호스트에서는 ANDROID_SERIAL(adb)과
# MAESTRO_DEVICE(maestro — maestro는 ANDROID_SERIAL을 보지 않는다)에 같은
# 시리얼을 넣는다. CI 러너에는 기기가 한 대뿐이라 둘 다 비어 있다.
set -e

# 실험(exp/e2e-adb-trace): ADB_TRACE는 에뮬레이터 단계 env로 adb 서버에만 켠다. 이
# 스크립트가 띄우는 adb 클라이언트까지 켜면 추적이 stderr로 흘러 잡 로그를 채우고
# adb-state 감시(2>&1)가 상태 대신 추적 머리글을 잡는다.
unset ADB_TRACE

app=com.anonymous.unikitexpo
maestro_device_args=""
if [ -n "${MAESTRO_DEVICE:-}" ]; then
  maestro_device_args="--device $MAESTRO_DEVICE"
fi

adb install -r apps/expo/android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081
# 실험(exp/e2e-adb-trace): 게스트 로그 버퍼 확대. 이 러너는 분당 약 4~5MB 찍어 기본
# 버퍼(에뮬레이터가 부팅 시 logcat -G 2M로 설정)에는 약 10초치만 남는다 — 실행
# 46321384628의 logcat.txt가 9.5초치였다. Maestro는 흐름마다 logcat -c로 비우므로
# 흐름 시작 이전의 adbd 접속 이력(host-N 연결·해제)은 스위트 직전 덤프에만 남는다.
adb logcat -G 64M

# 증거는 점이 아닌 디렉터리(e2e-evidence/)에 — upload-artifact v4는 점
# 디렉터리(.maestro)를 직접 지정해도 못 찾는다(실행 45855459563). Maestro가
# --debug-output 아래 남기는 호스트 로그(.maestro/tests/<시각>/maestro.log)도
# 같은 이유로 늘 누락됐다(실행 46267535037·46267981746 — 흐름 실패 원문이
# 아티팩트에 없었다). 호스트 로그·명령별 결과·단계 스크린샷은 --test-output-dir로
# 비숨김 경로에 받는다.
mkdir -p e2e-evidence
metro_log=e2e-evidence/metro.log

# Metro를 서브셸이 아니라 이 셸의 직접 자식으로(exec) 띄워 PID를 잡고, EXIT에서
# 정리한다 — 증거 업로드 시 metro.log를 연 채 남아 있지 않게.
(cd apps/expo && exec bun x expo start --port 8081) > "$metro_log" 2>&1 &
METRO_PID=$!

# adb 전송 상태의 변화를 기록한다 — "device offline"이 흐름 실패의 원인인지
# 결과인지를 가리는 근거. 46264516648에서는 흐름 실패 뒤 정리 단계의 예외문
# (host:transport:emulator-5554: device offline)으로만 드러났고, 46267535037에서는
# 게스트 logcat이 끊기지 않았는데(인접 줄 최대 간격 1.1초) 2번째 플로우가
# launchApp에서 3초 만에 죽었다 — 같은 로그 13:38:35에 adbd가 "Remote process
# closed the socket"을 남겼다(게스트 입장에서 호스트 쪽이 먼저 끊음). 호스트 쪽
# 상태를 따로 남긴다.
adb_state_log=e2e-evidence/adb-state.log
(
  last=""
  while sleep 0.25; do
    state=$(adb get-state 2>&1 | tr -d '\r' | grep -v ' adb ' | head -1)
    if [ "$state" != "$last" ]; then
      echo "$(date -u +%H:%M:%S.%3N) $state"
      last="$state"
    fi
  done
) > "$adb_state_log" 2>&1 &
ADB_WATCH_PID=$!

cleanup() {
  # 호스트 adb 서버 자체 로그 — 전송이 끊긴 이유(read/write failed의 errno)가
  # 호스트 쪽에서는 여기에만 남는다(실행 46321384628: 게스트 adbd는 "host-17:
  # connection terminated: write failed"를 남겼지만 에뮬레이터가 닫은 이유는
  # 호스트 로그에 있다). 서버는 첫 adb 클라이언트가 띄우며 $TMPDIR/adb.<uid>.log에
  # 쓴다.
  for adb_log in "${TMPDIR:-/tmp}"/adb.*.log; do
    if [ -f "$adb_log" ]; then
      cp "$adb_log" e2e-evidence/adb-server.log 2>/dev/null || true
    fi
  done
  # 실험: 에뮬레이터 프로세스에 LD_PRELOAD한 interposer(.maestro/exp/adbtrace.c)가 남긴
  # adb 호스트 소켓의 send/recv/close 기록(errno·백트레이스).
  cp "${ADBTRACE_OUT:-/nonexistent}" e2e-evidence/adbtrace.log 2>/dev/null || true
  cp "${ADBTRACE_OUT:-/nonexistent}.stderr" e2e-evidence/emulator-stderr.log 2>/dev/null || true
  kill "$METRO_PID" "$ADB_WATCH_PID" 2>/dev/null || true
  i=0
  while kill -0 "$METRO_PID" 2>/dev/null && [ "$i" -lt 25 ]; do i=$((i + 1)); sleep 0.2; done
}
trap cleanup EXIT
trap 'cleanup; exit 1' INT TERM

# Metro가 8081을 듣기 전에 앱이 번들을 당기면 red screen이 뜬다 — /status가
# 응답한 뒤에 플로우(launchApp)를 시작한다(최대 120초 대기). 시작 도중 죽으면
# 맹목적으로 120초를 기다리지 않고 즉시 실패시키며, 대기 실패도 여기서 끝낸다
# — 그냥 넘기면 maestro의 launch 타임아웃으로 엉뚱하게 귀결된다.
metro_ready=0
for i in $(seq 1 60); do
  if ! kill -0 "$METRO_PID" 2>/dev/null; then
    echo "Metro가 시작 도중 죽었다 — $metro_log 참고"
    exit 1
  fi
  if curl -sf -o /dev/null http://localhost:8081/status; then metro_ready=1; break; fi
  sleep 2
done
if [ "$metro_ready" != "1" ]; then
  echo "Metro가 120초 내에 8081을 듣기 시작하지 않았다 — $metro_log 참고"
  exit 1
fi

# 번들 예열 — 차가운 Metro 첫 빌드(러너 4 vCPU에서 40~60초)를 앱이 기다리지
# 않게 먼저 돌린다. dev client의 번들 요청은 타임아웃이 있어, 빌드 완료 전에
# 연결이 끊기면 loadJSBundleFromAssets 폴백 에러 화면으로 빠진다(실행
# 46129776499 — 두 플로우 모두 첫 어설션 "UniKit UI"에서 사망, metro.log에는
# 번들 완료 기록만 남음). 두 단계로 나눈다.
#
# 1단계(curl)는 빌드 실패를 여기서 끝내는 역할. Metro는 번들 빌드 실패를
# 터미널 로그에 남기지 않는다 — 오류는 HTTP 응답 본문에만 실린다(2026-11-29 로컬
# 재현: 문법 오류 주입 시 metro.log에 기록 0건). 본문을 증거로 남긴다.
# URL은 앱이 실제로 보내는 요청 그대로(2026-11-29 로컬 캡처 — 다시 받으려면
# .maestro/capture-bundle-url.js). 핵심은 가상 엔트리
# 경로 /.expo/.virtual-metro-entry.bundle로 요청하는 것이다 — Metro가 앱의 요청에
# 하는 재작성(엔트리 해석·transform.routerRoot·transform.reactCompiler 등 보정)을
# 예열도 똑같이 받는다. 워크스페이스 호이스팅으로 /index.bundle은 루트 ./index를
# 찾다 404 낸다(UnableToResolveError 실증).
#
# 2단계(앱 기동)는 예열의 정합성을 추측이 아니라 실측으로 보증한다. 기존 예열은
# 재작성을 거치지 않는 실제 경로에 다른 파라미터로 요청해 늘 캐시 미스였다 —
# 실행 46252801197·46267535037의 metro.log에서 예열과 앱 요청이 각각 30~40초씩
# 빌드됐고, 46267535037에서는 첫 프레임까지 +52.8초 걸렸다. 앱을 한 번 기동해 앱이
# 요청하는 번들이 빌드되길 기다리므로, SDK 업그레이드로 요청이 바뀌어도(= 1단계
# 미스) 플로우는 빠른 기동으로 시작하고 미스는 경고로 보인다.
echo "번들 예열 중(차가운 첫 빌드)..."
prewarm_url="http://localhost:8081/.expo/.virtual-metro-entry.bundle?platform=android&dev=true&lazy=true&minify=false&app=${app}&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server"
prewarm_body=e2e-evidence/prewarm-response.txt
prewarm_http=$(curl -s -o "$prewarm_body" -w '%{http_code}' --max-time 300 "$prewarm_url") || prewarm_http="curl 실패"
if [ "$prewarm_http" != "200" ]; then
  echo "번들 예열 실패(HTTP ${prewarm_http}) — 빌드 오류는 $prewarm_body, Metro 로그는 $metro_log 참고"
  head -c 4000 "$prewarm_body" 2>/dev/null || true
  exit 1
fi
rm -f "$prewarm_body"
echo "번들 예열 완료"

launcher=$(adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER "$app" | tail -1 | tr -d '\r')
builds_before=$(grep -c 'Android Bundled' "$metro_log" || true)
adb shell am force-stop "$app"
adb shell am start -n "$launcher" >/dev/null
i=0
while [ "$(grep -c 'Android Bundled' "$metro_log" || true)" -le "$builds_before" ]; do
  i=$((i + 1))
  if ! kill -0 "$METRO_PID" 2>/dev/null; then
    echo "앱 번들 빌드 중 Metro가 죽었다 — $metro_log 참고"
    exit 1
  fi
  if [ "$i" -gt 300 ]; then
    echo "앱이 요청한 번들이 300초 내에 빌드되지 않았다 — 앱이 요청을 보내지 않았거나 Metro가 실패했다. $metro_log 참고"
    exit 1
  fi
  sleep 1
done
adb shell am force-stop "$app"
app_build_ms=$(grep 'Android Bundled' "$metro_log" | tail -1 | sed -E 's/^Android Bundled ([0-9]+)ms.*/\1/')
echo "앱 번들 빌드: ${app_build_ms}ms"
if [ "$app_build_ms" -gt 10000 ]; then
  echo "::warning::번들 예열 캐시 미스 — 앱 요청 빌드 ${app_build_ms}ms. 1단계의 예열 URL이 앱의 실제 요청과 어긋났다(.maestro/capture-bundle-url.js로 요청 줄을 받아 prewarm_url을 갱신). 플로우는 2단계 덕에 영향이 없다."
fi

# Maestro 산출물 — 흐름별 commands.json(명령·상태·오류 메시지)·logs/maestro.log
# (호스트 로그)·logs/device-logcat.txt·단계 스크린샷·계층, 그리고 JUnit 리포트.
run_suite() {
  adb logcat -d -v threadtime > "e2e-evidence/logcat-pre-suite-$1.txt" 2>/dev/null || true
  echo "maestro $1 시작 $(date -u +%H:%M:%S.%3N)"
  maestro test $maestro_device_args .maestro/ \
    --test-output-dir e2e-evidence/maestro-run \
    --format junit --output e2e-evidence/maestro-junit.xml
}

print_failures() {
  grep -E '<testcase |<failure' e2e-evidence/maestro-junit.xml 2>/dev/null | sed -E 's/^ +//' | cut -c1-300 || true
}

# 최종 화면 스크린샷 + logcat + 접근성 트리 — 앱이 어느 화면에서 멈춰 있었는지
# 기계적으로 판독한다. logcat을 uiautomator dump보다 먼저 뜬다: dump는 Maestro의
# UiAutomationService와 부딪혀 자기 FATAL EXCEPTION을 logcat에 남기고, 그 뒤에
# 받으면 앱 크래시로 오인하기 쉽다(실행 46264516648).
capture_device_state() {
  timeout 30 adb exec-out screencap -p > e2e-evidence/final-screen.png 2>/dev/null || true
  timeout 30 adb logcat -d > e2e-evidence/logcat.txt 2>/dev/null || true
  timeout 30 adb shell uiautomator dump /sdcard/e2e-dump.xml >/dev/null 2>&1 || true
  timeout 30 adb shell cat /sdcard/e2e-dump.xml > e2e-evidence/final-hierarchy.xml 2>/dev/null || true
}

# 실험(exp/e2e-adb-trace-preload): 게스트 쪽 근거. 커널 vsock 트레이스포인트는
# 패킷 단위로 op·len·buf_alloc·fwd_cnt를 기록하고, sendmsg kretprobe는 adbd의
# write() 반환값(-errno)을 남긴다 — 어느 쪽이 먼저 RST/SHUTDOWN을 보냈는지와
# 실패의 errno를 가린다. adbd 로그(persist.adb.trace_mask)는 켜지 않는다: 켠
# 7건(46340041286 외 6건)이 모두 통과해 단절을 가린다. userdebug 이미지라
# adb root로 켠 뒤 adb unroot로 되돌린다. 에뮬레이터 프로세스의 stderr은
# interposer가 ADBTRACE_OUT.stderr로 돌린다(액션은 모으지 않는다).
guest_probe_dir() {
  adb shell cat /data/local/tmp/tracing_dir 2>/dev/null | tr -d '\r'
}

guest_probe_setup() {
  adb root >/dev/null 2>&1 || true
  adb wait-for-device || true
  adb logcat -G 64M >/dev/null 2>&1 || true
  adb shell 'for d in /sys/kernel/tracing /sys/kernel/debug/tracing; do
    [ -d "$d/events/vsock" ] && echo $d > /data/local/tmp/tracing_dir && break
  done
  t=$(cat /data/local/tmp/tracing_dir 2>/dev/null)
  [ -n "$t" ] || { echo "tracing dir with vsock events not found"; exit 1; }
  echo 16384 > "$t/buffer_size_kb"
  echo nop > "$t/current_tracer"
  echo 0 > "$t/events/vsock/virtio_transport_recv_pkt/filter"
  echo 0 > "$t/events/vsock/virtio_transport_alloc_pkt/filter"
  echo 1 > "$t/events/vsock/virtio_transport_recv_pkt/enable"
  echo 1 > "$t/events/vsock/virtio_transport_alloc_pkt/enable"
  echo 0 > "$t/events/kv/enable" 2>/dev/null
  for e in send_info do_close sendmsg_ret; do echo '!stacktrace' > "$t/events/kv/$e/trigger" 2>/dev/null; done
  echo > "$t/kprobe_events" 2>/dev/null
  echo "r:kv/sendmsg_ret vsock_connectible_sendmsg ret=\$retval" > "$t/kprobe_events"
  echo "p:kv/sendmsg_enter vsock_connectible_sendmsg len=%dx" >> "$t/kprobe_events"
  echo "p:kv/do_close virtio_transport_do_close" >> "$t/kprobe_events"
  echo "p:kv/send_info virtio_transport_send_pkt_info op=+30(%si):u16 len=+24(%si):u32 flags=+32(%si):u32 remote_port=+4(%si):u32" >> "$t/kprobe_events"
  echo 1 > "$t/events/kv/enable"
  echo "stacktrace if op == 3 || op == 4 || op == 7" > "$t/events/kv/send_info/trigger"
  echo "stacktrace" > "$t/events/kv/do_close/trigger"
  echo "stacktrace if ret < 0" > "$t/events/kv/sendmsg_ret/trigger"
  echo "kv triggers: $(cat $t/events/kv/send_info/trigger $t/events/kv/do_close/trigger $t/events/kv/sendmsg_ret/trigger 2>/dev/null | grep -c stacktrace)/3"
  echo "kv events: $(ls $t/events/kv | tr '\n' ' ')"
  echo > "$t/trace"
  echo 1 > "$t/tracing_on"
  echo "tracing dir: $t"
  cat "$t/kprobe_events"' || echo "::warning::커널 vsock 트레이스포인트를 켜지 못했다"
  adb shell 'cat > /data/local/tmp/mem-snap.sh' <<'MEMEOF' || true
tag=$1
{
  echo "WALL $(date +%s.%N) UPTIME $(cut -d" " -f1 /proc/uptime)"
  cat /proc/meminfo
  echo "--- buddyinfo"
  cat /proc/buddyinfo
  echo "--- vmstat"
  grep -E "^(pgalloc_normal|allocstall_normal|allocstall_movable|compact_stall|compact_success|compact_fail|oom_kill|pgsteal_direct|pgscan_direct|pgscan_kswapd|kswapd_low_wmark_hit_quickly|kswapd_high_wmark_hit_quickly|pswpin|pswpout|balloon_inflate|balloon_deflate) " /proc/vmstat
  echo "--- stat"
  grep -E "^(cpu |ctxt|processes)" /proc/stat
  } > /data/local/tmp/mem-$tag.txt 2>&1
MEMEOF
  adb unroot >/dev/null 2>&1 || true
  sleep 4
  adb wait-for-device || true
  echo "adbd root=$(adb shell getprop service.adb.root 2>/dev/null | tr -d '\r') trace_mask=[$(adb shell getprop persist.adb.trace_mask 2>/dev/null | tr -d '\r')]"
}

guest_probe_mem() {
  timeout 30 adb shell "sh /data/local/tmp/mem-snap.sh $1" >/dev/null 2>&1 || true
  timeout 30 adb exec-out cat "/data/local/tmp/mem-$1.txt" > "e2e-evidence/guest-probe-$2/mem-$1.txt" 2>/dev/null || true
}

guest_probe_capture() {
  dir=e2e-evidence/guest-probe-$1
  mkdir -p "$dir"
  guest_probe_mem pre "$1"
  timeout 60 adb shell -T 'cat "$(ls -t /data/adb/adb-* 2>/dev/null | head -1)"' > "$dir/adbd.log" 2>/dev/null || true
  timeout 90 adb shell 't=$(cat /data/local/tmp/tracing_dir 2>/dev/null); [ -n "$t" ] || exit 1
  echo "WALL $(date +%s.%N) UPTIME $(cut -d" " -f1 /proc/uptime)" > "$t/trace_marker"
  grep -v "op=RW " "$t/trace" | grep -v "sendmsg_enter" | grep -v -E "sendmsg_ret: .*ret=[0-9]+$" > /data/local/tmp/vsock-norw.txt
  tail -n 6000 "$t/trace" > /data/local/tmp/vsock-tail.txt
  echo > "$t/trace"' || true
  timeout 60 adb exec-out cat /data/local/tmp/vsock-norw.txt > "$dir/vsock-norw.txt" 2>/dev/null || true
  timeout 60 adb exec-out cat /data/local/tmp/vsock-tail.txt > "$dir/vsock-tail.txt" 2>/dev/null || true
  adb wait-for-device || true
  sleep 3
  adb wait-for-device || true
  timeout 90 adb shell 't=$(cat /data/local/tmp/tracing_dir 2>/dev/null); [ -n "$t" ] || exit 1
  echo "WALL $(date +%s.%N) UPTIME $(cut -d" " -f1 /proc/uptime)" > "$t/trace_marker"
  grep -v "op=RW " "$t/trace" | grep -v "sendmsg_enter" | grep -v -E "sendmsg_ret: .*ret=[0-9]+$" > /data/local/tmp/vsock-post.txt
  tail -n 3000 "$t/trace" > /data/local/tmp/vsock-post-tail.txt
  logcat -d -b all 2>/dev/null | grep -E "adbd|connection terminated|device offline" | tail -n 80 > /data/local/tmp/vsock-post-logcat.txt
  logcat -d -b kernel -t 4000 > /data/local/tmp/kernel-post.txt 2>&1' || true
  guest_probe_mem post "$1"
  timeout 60 adb exec-out cat /data/local/tmp/vsock-post.txt > "$dir/vsock-post.txt" 2>/dev/null || true
  timeout 60 adb exec-out cat /data/local/tmp/vsock-post-tail.txt > "$dir/vsock-post-tail.txt" 2>/dev/null || true
  timeout 60 adb exec-out cat /data/local/tmp/vsock-post-logcat.txt > "$dir/vsock-post-logcat.txt" 2>/dev/null || true
  timeout 60 adb exec-out cat /data/local/tmp/kernel-post.txt > "$dir/kernel-post.txt" 2>/dev/null || true
}

guest_probe_repro() {
  apk=$(adb shell pm path com.anonymous.unikitexpo 2>/dev/null | head -1 | tr -d '\r' | cut -d: -f2)
  [ -n "$apk" ] || { echo "repro: apk not found"; return 0; }
  ok=0
  for i in 1 2 3; do
    tmp=$(mktemp)
    timeout 120 adb exec-out cat "$apk" > "$tmp" 2>/dev/null
    rc=$?
    bytes=$(wc -c < "$tmp")
    rm -f "$tmp"
    if [ "$rc" = "0" ] && [ "$bytes" -gt 1000000 ]; then ok=$((ok + 1)); fi
    echo "repro pull $i: adb_rc=$rc bytes=$bytes"
    adb wait-for-device >/dev/null 2>&1 || true
    sleep 2
  done
  echo "repro ok=$ok/3"
}

guest_probe_setup
maestro_rc=0
run_suite attempt-1 || maestro_rc=$?

if [ "$maestro_rc" != "0" ]; then
  capture_device_state
  guest_probe_capture attempt-1
  echo "=== Maestro 1차 시도 — 흐름별 결과(JUnit) ==="
  print_failures
fi

# 재시도는 한 번만. 에뮬레이터와 호스트 adb 서버 사이 전송은 실행 도중 수 초간
# offline으로 빠질 때가 있다 — 흐름 launchApp의 첫 adb 셸(am force-stop)이
# "device offline"으로 거부되고 기기 서버 연결도 함께 죽는다(실행 46275220999:
# adb-state.log 15:00:22 offline → 15:00:24 복귀, 게스트 adbd는 재시작되지
# 않음, 같은 실행의 2차 시도는 2/2 통과. 같은 커밋의 재실행만으로 통과한 사례도
# 있다: 9660ded·fc3725c). 1차 증거는 attempt-1/로 보존되므로 가려지지 않는다
# — 두 번 다 같은 단계에서 실패하면 결함, 재시도만 통과하면 플레이크다.
if [ "$maestro_rc" != "0" ]; then
  echo "::warning::Maestro 1차 시도 실패 — 증거를 e2e-evidence/attempt-1/로 보존하고 한 번 재시도한다"
  mkdir -p e2e-evidence/attempt-1
  for name in maestro-run maestro-junit.xml final-screen.png final-hierarchy.xml logcat.txt; do
    if [ -e "e2e-evidence/$name" ]; then
      mv "e2e-evidence/$name" e2e-evidence/attempt-1/
    fi
  done
  i=0
  until adb get-state >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -gt 60 ]; then break; fi
    sleep 2
  done
  maestro_rc=0
  run_suite attempt-2 || maestro_rc=$?
  if [ "$maestro_rc" != "0" ]; then
    capture_device_state
    guest_probe_capture attempt-2
    echo "=== Maestro 2차 시도 — 흐름별 결과(JUnit) ==="
    print_failures
  fi
else
  guest_probe_capture control
  guest_probe_repro
  guest_probe_capture repro
fi
exit "$maestro_rc"
