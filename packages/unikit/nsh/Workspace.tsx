import { Scroll, signal, View, windowSize, type JSX, type ScrollRef } from "nsh";
import { Button, Sheet } from "nsh/base";
import { Action, control, Hint, Label, panel, row } from "./Primitives";

export function Breadcrumb(p: { root: string; current: string; onRoot: () => void }) {
  return (
    <View role="navigation" accessibilityLabel="Breadcrumb" class={row}>
      <Action label={p.root} onPress={p.onRoot} />
      <Hint>/</Hint>
      <Label>{p.current}</Label>
    </View>
  );
}
export function Sidebar(p: {
  open: boolean;
  onOpen: (open: boolean) => void;
  children?: JSX.Element;
  rail?: { label: string; icon: string; select: () => void }[];
}) {
  const collapsed = signal(false);
  return (
    <>
      {windowSize().width >= 600 && p.rail ? (
        <View
          role="navigation"
          accessibilityLabel="Workspace rail"
          class="self-start gap-2 border-r border-border pr-2"
          style={{ width: collapsed() ? 62 : 128 }}
        >
          <Button
            class={control}
            accessibilityLabel={collapsed() ? "Expand sidebar" : "Collapse sidebar"}
            onPress={() => collapsed.set(!collapsed())}
          >
            <Label>{collapsed() ? "»" : "« Collapse"}</Label>
          </Button>
          {p.rail.map((item) => (
            <Button class={control} accessibilityLabel={item.label} onPress={item.select}>
              <Label>{collapsed() ? item.icon : item.label}</Label>
            </Button>
          ))}
        </View>
      ) : (
        <Sheet
          side="left"
          open={p.open}
          onOpenChange={({ open }) => p.onOpen(open)}
          popupClass={panel}
          accessibilityLabel="Workspace sidebar"
        >
          {p.children}
        </Sheet>
      )}
    </>
  );
}
export function MessageScroller(p: {
  children?: JSX.Element;
  class?: string;
  label?: string;
  showStatus?: boolean;
  onVisibilityChange?: (atEnd: boolean) => void;
}) {
  let scroll: ScrollRef | undefined;
  let contentHeight = 0;
  const follow = signal(true);
  const atEnd = signal(true);
  let viewport = 0;
  let offset = 0;
  const updateVisibility = () => {
    const visible = offset + viewport >= contentHeight - 8;
    if (visible === atEnd()) return;
    atEnd.set(visible);
    p.onVisibilityChange?.(visible);
  };
  const toEnd = () => scroll?.scrollTo({ y: contentHeight, animated: false });
  const jump = (end: boolean) => {
    follow.set(end);
    if (end) toEnd();
    else scroll?.scrollTo({ y: 0, animated: false });
  };
  return (
    <View class="gap-2">
      <Scroll
        class={p.class ?? "h-44 rounded-(--radius) border border-border"}
        ref={(r) => {
          scroll = r;
        }}
        accessibilityLabel={p.label ?? "Thread history"}
        focusable
        captureKeys={["home", "end"]}
        onKeyDown={(e) => {
          if (e.key === "Home" || e.key === "End") jump(e.key === "End");
        }}
        onLayout={({ bounds }) => {
          viewport = bounds.size.height;
          updateVisibility();
        }}
        onScroll={(e) => {
          const moved = e.offset.y !== offset;
          offset = e.offset.y;
          viewport = e.size.height;
          contentHeight = e.contentSize.height;
          updateVisibility();
          if (moved) follow.set(atEnd());
        }}
      >
        <View
          class="gap-3 p-3"
          onLayout={({ bounds }) => {
            contentHeight = bounds.size.height;
            updateVisibility();
            if (follow()) toEnd();
          }}
        >
          {p.children}
        </View>
      </Scroll>
      {p.showStatus && <Hint>{follow() ? "Following latest" : "Follow paused"}</Hint>}
      {p.showStatus && <Hint>{atEnd() ? "Latest message in view" : "More messages below"}</Hint>}
      <View class={row}>
        <Action label="First message" onPress={() => jump(false)} />
        <Action label="Latest message" onPress={() => jump(true)} />
      </View>
    </View>
  );
}
