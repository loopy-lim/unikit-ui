import { Action, Card, Hint, useToast as useCatalogToast, Toaster as CatalogToastScope } from "@unikit-bridge/ui/nsh";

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
  return useCatalogToast() ? (
    <NotificationTrigger />
  ) : (
    <CatalogToastScope>
      <NotificationTrigger />
    </CatalogToastScope>
  );
}
