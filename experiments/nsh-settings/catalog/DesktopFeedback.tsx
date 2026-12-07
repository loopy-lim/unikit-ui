import { cleanup, context, Overlay, safeArea, signal, View, type JSX } from "nsh";
import { Toast, ToastStack } from "nsh/base";
import { Action, Card, Hint, Label, panel, row } from "./Primitives";

type Notice = { id: number; title: string; action?: { label: string; run: () => void } };
type NoticeInput = (id: number) => Omit<Notice, "id">;
const feed = context<((notice: NoticeInput) => void) | undefined>(undefined);
export function useCatalogToast() {
  return feed();
}
export function CatalogToastScope(p: { children?: JSX.Element }) {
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
    notices.set([...notices(), { ...input(id), id }]);
    timers.set(
      id,
      setTimeout(() => dismiss(id), 6000),
    );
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
function NotificationTrigger() {
  const show = useCatalogToast()!;
  return (
    <Card title="Notification stack" detail="Sonner · stack, review, dismiss, or wait six seconds">
      <Action
        label="Show notification"
        onPress={() =>
          show((id) => ({
            title: `Proof ${id} ready`,
            action: {
              label: `Acknowledge ${id}`,
              run: () => show(() => ({ title: `Acknowledged proof ${id}` })),
            },
          }))
        }
      />
      <Hint>Notifications belong to this catalog and survive a change of chapter.</Hint>
    </Card>
  );
}
export function NotificationSample() {
  return feed() ? (
    <NotificationTrigger />
  ) : (
    <CatalogToastScope>
      <NotificationTrigger />
    </CatalogToastScope>
  );
}
