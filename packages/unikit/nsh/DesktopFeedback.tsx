import { cleanup, context, Overlay, safeArea, signal, View, type JSX } from "nsh";
import { Toast, ToastStack } from "nsh/base";
import { Action, Label, panel, row } from "./Primitives";

type Notice = { id: number; title: string; action?: { label: string; run: () => void } };
type NoticeContent = Omit<Notice, "id">;
type NoticeInput = NoticeContent | ((id: number) => NoticeContent);
const feed = context<((notice: NoticeInput) => () => void) | undefined>(undefined);
export function useToast() {
  return feed();
}
export function Toaster(p: { children?: JSX.Element; duration?: number }) {
  const notices = signal<Notice[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let sequence = 0;
  function dismiss(id: number) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    notices.set(notices().filter((n) => n.id !== id));
  }
  function enqueue(input: NoticeInput) {
    const id = ++sequence;
    const content = typeof input === "function" ? input(id) : input;
    notices.set([...notices(), { ...content, id }]);
    const close = () => dismiss(id);
    const duration = p.duration ?? 6000;
    if (duration > 0) timers.set(id, setTimeout(close, duration));
    return close;
  }
  cleanup(() => timers.forEach((timer) => clearTimeout(timer)));
  return (
    <feed.Provider value={enqueue}>
      <View class="flex-1">
        {p.children}
        <Overlay
          style={{
            pointerEvents: "box-none",
            left: 12,
            right: 12,
            bottom: safeArea().bottom + 12,
            alignItems: "center",
          }}
        >
          <ToastStack
            placement="bottomCenter"
            style={{ width: "100%", maxWidth: 380 }}
            onCancel={() => {
              const newest = notices().at(-1);
              if (newest) dismiss(newest.id);
            }}
          >
            <Each of={notices()} key={(n: Notice) => n.id}>
              {(item) => (
                <Toast
                  class={panel}
                  accessibilityLabel={item().title}
                  onDismissRequest={() => dismiss(item().id)}
                >
                  <Label>{item().title}</Label>
                  <View class={row}>
                    {item().action && (
                      <Action
                        label={item().action!.label}
                        onPress={() => {
                          const n = item();
                          dismiss(n.id);
                          n.action?.run();
                        }}
                      />
                    )}
                    <Action label={`Dismiss ${item().id}`} onPress={() => dismiss(item().id)} />
                  </View>
                </Toast>
              )}
            </Each>
          </ToastStack>
        </Overlay>
      </View>
    </feed.Provider>
  );
}
