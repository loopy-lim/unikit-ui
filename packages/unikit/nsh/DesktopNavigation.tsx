import { signal, View, type ViewRef } from "nsh";
import { Button } from "nsh/base";
import { Body, control, Label, panel, row } from "./Primitives";

type Destination = string | { label: string; pages: string[] };
export function NavigationMenu(p: { pages: Destination[]; onSelect: (page: string) => void }) {
  const group = signal("");
  const choose = (page: string) => {
    group.set("");
    p.onSelect(page);
  };
  return (
    <View role="navigation" accessibilityLabel="Workspace pages" class="gap-2">
      <View class={row}>
        {p.pages.map((page) =>
          typeof page === "string" ? (
            <Button class={control} onPress={() => choose(page)}>
              <Label>{page}</Label>
            </Button>
          ) : (
            <Button
              class={control}
              accessibilityLabel={page.label}
              accessibilityState={{ expanded: group() === page.label }}
              onPress={() => group.set(group() === page.label ? "" : page.label)}
            >
              <Label>{page.label}</Label>
            </Button>
          ),
        )}
      </View>
      {p.pages.map((page) =>
        typeof page !== "string" && group() === page.label ? (
          <View class={panel} accessibilityLabel={`${page.label} destinations`}>
            {page.pages.map((leaf) => (
              <Button class={control} onPress={() => choose(`${page.label} / ${leaf}`)}>
                <Body>{leaf}</Body>
              </Button>
            ))}
          </View>
        ) : null,
      )}
    </View>
  );
}

export function MenuBar(p: {
  groups: { label: string; items: string[] }[];
  onChoose: (value: string) => void;
}) {
  const opened = signal(-1);
  const anchors: ViewRef[] = [];
  const close = () => {
    anchors[opened()]?.focus();
    opened.set(-1);
  };
  return (
    <View class="gap-2">
      <View role="menubar" class={row}>
        {p.groups.map((group, i) => (
          <View
            role="menuitem"
            accessibilityLabel={group.label}
            accessibilityState={{ expanded: opened() === i }}
            focusable
            class={control}
            ref={(r) => {
              anchors[i] = r;
            }}
            onPress={() => {
              anchors[i]?.focus();
              opened.set(opened() === i ? -1 : i);
            }}
            captureKeys={["left", "right", "down", "escape", "enter", "space"]}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const next = (i + (e.key === "ArrowRight" ? 1 : -1) + p.groups.length) % p.groups.length;
                anchors[next]?.focus();
                if (opened() >= 0) opened.set(next);
              } else if (e.key === "ArrowDown") opened.set(i);
              else if (e.key === "Escape") close();
              else if (e.key === "Enter" || e.key === " ") opened.set(opened() === i ? -1 : i);
            }}
          >
            <Label>{group.label}</Label>
          </View>
        ))}
      </View>
      {opened() >= 0 && (
        <View
          role="menu"
          class={panel}
          captureKeys={["escape"]}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          {p.groups[opened()]?.items.map((item) => (
            <Button
              class={control}
              onPress={() => {
                close();
                p.onChoose(item);
              }}
            >
              <Body>{item}</Body>
            </Button>
          ))}
        </View>
      )}
    </View>
  );
}
