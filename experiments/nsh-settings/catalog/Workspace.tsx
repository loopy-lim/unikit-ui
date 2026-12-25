import { Image, signal, View, windowSize } from "nsh";
import {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger, Avatar,
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, Collapsible,
  Pagination, ResizablePanel, ResizablePanelGroup, Tab, Tabs, Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow, Action, AspectRatio, Attachment, Badge, Body, Bubble,
  Card, control, Direction, Empty, Hint, Item, Kbd, Label, Marker, Message, row,
  Separator, Skeleton, Spinner, NavigationMenu, Breadcrumb, Sidebar, MessageScroller,
} from "@unikit-bridge/ui/nsh";

export function NavigationSample() {
  const sidebar = signal(false);
  const place = signal("Overview");
  const page = signal(1);
  const tab = signal("Brief");
  const rtl = signal(false);
  return (
    <View class="gap-4">
      <Card
        title="Workspace routes"
        detail="Browse workspace collections, or jump to a destination in the sidebar."
      >
        <View class="flex-row items-start gap-3">
          <Sidebar
            open={sidebar()}
            onOpen={(v) => sidebar.set(v)}
            rail={[
              { label: "Overview", icon: "⌂", select: () => place.set("Overview") },
              { label: "Archive", icon: "▤", select: () => place.set("Archive") },
            ]}
          >
            <Label>Workspace pages</Label>
            <NavigationMenu
              pages={["Overview", "Archive"]}
              onSelect={(v) => {
                place.set(v);
                sidebar.set(false);
              }}
            />
            <Action label="Close sidebar" onPress={() => sidebar.set(false)} />
          </Sidebar>
          <View class="min-w-0 flex-1 gap-2">
            {windowSize().width < 600 && <Action label="Browse sidebar" onPress={() => sidebar.set(true)} />}
            <Breadcrumb root="Workspace" current={place()} onRoot={() => place.set("Overview")} />
            <Direction rtl={rtl()}>
              <NavigationMenu
                pages={[
                  { label: "Assets", pages: ["Covers", "Logos"] },
                  { label: "Reviews", pages: ["Pending", "Approved"] },
                ]}
                onSelect={(v) => place.set(v)}
              />
            </Direction>
            <Action label="Reverse reading direction" onPress={() => rtl.set(!rtl())} />
          </View>
        </View>
      </Card>
      <Card title="Notebook" detail="Tabs · Pagination">
        <Tabs
          accessibilityLabel="Notebook tabs"
          class={row}
          orientation="horizontal"
          indicatorClass="bottom-0 h-0.5 bg-primary"
        >
          {["Brief", "Notes"].map((v) => (
            <Tab class={control} selected={tab() === v} onPress={() => tab.set(v)}>
              <Body>{v}</Body>
            </Tab>
          ))}
        </Tabs>
        <View role="tabpanel">
          <Body>{`${tab()} · page ${page()}`}</Body>
        </View>
        <Pagination
          page={page()}
          totalPages={3}
          onChange={({ page: next }) => page.set(next)}
          class={row}
          itemClass="size-9 rounded text-center text-foreground selected:bg-accent"
          previousAccessibilityLabel="Previous page"
          nextAccessibilityLabel="Next page"
          renderItem={({ kind, page }) => (
            <Body>{kind === "previous" ? "‹" : kind === "next" ? "›" : kind === "ellipsis" ? "…" : String(page)}</Body>
          )}
          accessibilityLabel="Notebook pages"
        />
      </Card>
    </View>
  );
}
export function LayoutSample() {
  const detail = signal(false);
  const index = signal(0);
  const expanded = signal<string[]>([]);
  return (
    <View class="gap-4">
      <Card title="Project notes" detail="Accordion · Collapsible">
        <Accordion value={expanded()} onChange={({ value }) => expanded.set(value)}>
          {["Overview", "Credits"].map((v) => (
            <AccordionItem value={v}>
              <AccordionHeader level={3}>
                <AccordionTrigger class={control}>
                  <Label>{v}</Label>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel>
                <Body>{v === "Overview" ? "A native pattern notebook." : "Built by the studio team."}</Body>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
        <Collapsible open={detail()} content={<Hint>All samples run inside the native host.</Hint>}>
          <Action label={detail() ? "Hide details" : "Show details"} onPress={() => detail.set(!detail())} />
        </Collapsible>
      </Card>
      <Card title="Cover studies" detail="Carousel · Aspect ratio">
        <Carousel
          index={index()}
          onChange={({ index: next }) => index.set(next)}
          accessibilityLabel="Cover studies"
        >
          <CarouselContent class="w-full h-32">
            {["Ink", "Paper", "Graphite"].map((v) => (
              <CarouselItem class="w-full h-full justify-center">
                <AspectRatio ratio={3}>
                  <Label>{v}</Label>
                </AspectRatio>
              </CarouselItem>
            ))}
          </CarouselContent>
          <View class={row}>
            <CarouselPrevious class={control} accessibilityLabel="Previous cover">
              <Body>Previous</Body>
            </CarouselPrevious>
            <CarouselNext class={control} accessibilityLabel="Next cover">
              <Body>Next</Body>
            </CarouselNext>
          </View>
        </Carousel>
        <Hint>{`Study ${index() + 1} of 3`}</Hint>
      </Card>
      <Card title="Split canvas" detail="Resizable · drag the divider">
        <View class="h-28">
          <ResizablePanelGroup
            axis="horizontal"
            handleClass="w-2 bg-border"
            handleAccessibilityLabel="Resize panes"
          >
            <ResizablePanel size={115} minSize={60}>
              <Body>Outline</Body>
            </ResizablePanel>
            <ResizablePanel minSize={60}>
              <Body>Canvas</Body>
            </ResizablePanel>
          </ResizablePanelGroup>
        </View>
      </Card>
    </View>
  );
}
const cover = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#244340"/><circle cx="177" cy="60" r="45" fill="#edb05a"/><path d="M16 35h88v9H16zm0 18h63v6H16zm0 15h48v6H16z" fill="#f7f2df"/></svg>')}`;
function LocalProof(p: { remove: () => void }) {
  const preview = signal(false);
  const status = signal("Local cover available");
  return (
    <Attachment name="proof.pdf" description="Local sample · bundled cover only" onRemove={p.remove}>
      <Action
        label={preview() ? "Close preview" : "Preview cover"}
        onPress={() => {
          status.set(preview() ? "Local cover available" : "Opening cover");
          preview.set(!preview());
        }}
      />
      {preview() && (
        <Image
          src={cover}
          accessibilityLabel="Proof cover: gold circle on green"
          style={{ width: "100%", height: 120, objectFit: "contain" }}
          onLoad={() => status.set("Cover ready")}
          onError={() => status.set("Cover unavailable")}
        />
      )}
      <Hint>{status()}</Hint>
    </Attachment>
  );
}
export function ConversationSample() {
  const count = signal(0);
  const file = signal(true);
  return (
    <View class="gap-4">
      <Card title="Studio thread" detail="Message scroller · Scroll area · Message · Bubble · Marker">
        <MessageScroller showStatus>
          <Marker>Today</Marker>
          <Message author="Mira">
            <Bubble>The first proof is ready.</Bubble>
          </Message>
          <Message author="You" outgoing>
            <Bubble>Thanks, reviewing now.</Bubble>
          </Message>
          {Array.from({ length: count() }, (_, i) => (
            <Message author="You" outgoing>
              <Bubble>{`Review note ${i + 1}`}</Bubble>
            </Message>
          ))}
        </MessageScroller>
        <Action label="Add review note" onPress={() => count.set(count() + 1)} />
      </Card>
      <Card title="Shared files" detail="Avatar · Item · Attachment · Badge · Empty · Separator">
        <Item
          leading={<Avatar name="Mira Chen" class="size-10 rounded-full" fallback={<Badge>MC</Badge>} />}
          title="Mira Chen"
          detail="Project owner"
          trailing={<Badge>Studio</Badge>}
        />
        <Separator />
        {file() ? (
          <LocalProof remove={() => file.set(false)} />
        ) : (
          <View class="gap-2">
            <Empty title="No files" description="Add the sample attachment to this thread." />
            <Action label="Attach sample" onPress={() => file.set(true)} />
          </View>
        )}
      </Card>
    </View>
  );
}
export function DataSample() {
  const loading = signal(false);
  return (
    <Card title="Release ledger" detail="Table · Skeleton · Spinner · Kbd">
      <Action label={loading() ? "Show ledger" : "Preview loading"} onPress={() => loading.set(!loading())} />
      {loading() ? (
        <View class={row}>
          <Spinner label="Loading releases" />
          <Skeleton />
        </View>
      ) : (
        <Table accessibilityLabel="Releases">
          <TableHeader>
            <TableRow>
              {["Channel", "Status"].map((v) => (
                <TableHead class="flex-1 p-2">
                  <Label>{v}</Label>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              ["Studio", "Ready"],
              ["Public", "Draft"],
            ].map((c) => (
              <TableRow>
                {c.map((v) => (
                  <TableCell class="flex-1 p-2">
                    <Body>{v}</Body>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Separator />
      <View class={row}>
        <Kbd>Tab</Kbd>
        <Hint>Move to the next control on a keyboard.</Hint>
      </View>
    </Card>
  );
}
