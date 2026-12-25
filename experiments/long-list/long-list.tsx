import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { Badge, Button, Input } from "@unikit-bridge/ui";
import { Pressable, Text, View } from "@unikit-bridge/ui/primitives";
import { useLocalSearchParams } from "expo-router";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Image, type ListRenderItemInfo } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import thumbnails from "../assets/long-list/images";

const heights = [112, 152, 192] as const;
const kinds = ["Inspection", "Repair", "Follow-up"] as const;
const facilities = ["Riverfront", "Harbour", "North Depot", "Central Plant", "Hill Station", "West Yard"] as const;
const subjects = ["Air handling unit", "Distribution panel", "Fire door", "Pressure sensor", "Cooling loop", "Conveyor motor", "Access controller"] as const;
const teams = ["Mechanical", "Electrical", "Facilities", "Safety"] as const;
const states = ["Scheduled", "In progress", "Awaiting review"] as const;

const makeOrder = (index: number) => {
  const kind = index % heights.length as 0 | 1 | 2;
  const id = `WO-${String(index + 1).padStart(5, "0")}`;
  const site = facilities[Math.floor(index / 7) % facilities.length]!;
  const subject = subjects[index % subjects.length]!;
  return {
    id,
    kind,
    site,
    height: heights[kind],
    title: `${subject} ${kinds[kind].toLowerCase()}`,
    team: teams[Math.floor(index / 3) % teams.length]!,
    status: states[Math.floor(index / 9) % states.length]!,
    description: `Check the ${subject.toLowerCase()} at ${site}. Record the condition, attach a marked photo and confirm the next service date.`,
    image: thumbnails[(index + Math.floor(index / 13)) % thumbnails.length]!,
    photoDate: `Dec ${index % 28 + 1}`,
    keywords: `${id} ${site} ${subject} ${kinds[kind]}`.toLowerCase(),
  };
};

type Order = ReturnType<typeof makeOrder>;
const orderKey = (order: Order) => order.id;
const orderKind = (order: Order) => kinds[order.kind];
const orderHeight = (order: Order) => order.height;
const listStyle = { flex: 1 } as const;
const thumbnailStyle = { width: 52, height: 52, borderRadius: 6 } as const;

const OrderCard = memo(function OrderCard({ order, saved, toggle }: {
  order: Order;
  saved: boolean;
  toggle: (id: string) => void;
}) {
  return (
    <View className="px-4 pb-2" style={{ height: order.height }}>
      <View className="flex-1 gap-2 rounded-lg border border-border bg-card p-3">
        <View className="flex-row items-start gap-3">
          <Image source={order.image} style={thumbnailStyle} aria-hidden />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="text-xs font-medium text-muted-foreground">{order.id}</Text>
            <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>{order.title}</Text>
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>{`${order.site} · ${order.team}`}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${saved ? "Remove" : "Save"} ${order.id}`}
            aria-selected={saved}
            className="min-h-10 justify-center rounded-md border border-border px-2 active:bg-muted"
            onPress={() => toggle(order.id)}
          >
            <Text className="text-xs font-medium text-foreground">{saved ? "Saved" : "Save"}</Text>
          </Pressable>
        </View>
        {order.kind > 0 && (
          <Text className="text-xs leading-4 text-muted-foreground" numberOfLines={2}>{order.description}</Text>
        )}
        {order.kind === 2 && (
          <View className="flex-row items-center gap-2">
            <Badge variant="secondary">{order.status}</Badge>
            <Text className="text-xs text-muted-foreground">{`Photo · ${order.photoDate}`}</Text>
          </View>
        )}
      </View>
    </View>
  );
});

export default function LongListExperiment() {
  const params = useLocalSearchParams<{ engine: string; size: string; buffer?: string }>();
  const legend = params.engine === "legend";
  const rowCount = params.size === "50000" ? 50_000 : 10_000;
  const compact = params.buffer === "compact";
  const windowSize = compact ? 2 : 3;
  const drawDistance = compact ? 350 : 720;
  const heading = `${legend ? "Legend List" : "FlatList"} · ${rowCount}`;
  const compactSetting = legend ? `drawDistance ${drawDistance}` : `windowSize ${windowSize}`;
  const orders = useMemo(() => Array.from({ length: rowCount }, (_, index) => makeOrder(index)), [rowCount]);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<ReadonlySet<string>>(() => new Set());
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term.length === 0 ? orders : orders.filter(order => order.keywords.includes(term));
  }, [orders, query]);
  const offsets = useMemo(() => {
    let next = 0;
    return filtered.map(order => {
      const offset = next;
      next += order.height;
      return offset;
    });
  }, [filtered]);
  const flatRef = useRef<FlatList<Order>>(null);
  const legendRef = useRef<LegendListRef>(null);
  const jump = (index: number) => {
    const offset = offsets[index];
    if (offset === undefined) return;
    if (legend) void legendRef.current?.scrollToOffset({ offset, animated: false });
    else flatRef.current?.scrollToOffset({ offset, animated: false });
  };
  const toggle = useCallback((id: string) => setSaved(current => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  }), []);
  const renderItem = useCallback(({ item }: Pick<ListRenderItemInfo<Order>, "item">) => (
    <OrderCard order={item} saved={saved.has(item.id)} toggle={toggle} />
  ), [saved, toggle]);
  const getItemLayout = useCallback((_: ArrayLike<Order> | null | undefined, index: number) => ({
    length: filtered[index]?.height ?? 0,
    offset: offsets[index] ?? 0,
    index,
  }), [filtered, offsets]);
  const listProps = { data: filtered, renderItem, keyExtractor: orderKey, style: listStyle,
    extraData: saved, keyboardShouldPersistTaps: "handled" as const, keyboardDismissMode: "on-drag" as const,
    ListEmptyComponent: <Text className="p-4 text-muted-foreground">No matching work orders</Text>,
  };

  return (
    <SafeAreaView style={listStyle}>
      <View className="flex-1 bg-background">
        <View className="gap-2 px-4 pb-3 pt-2">
          <View className="flex-row items-baseline justify-between gap-2">
            <Text className="text-lg font-semibold text-foreground" accessibilityRole="heading"
              accessibilityLabel={compact ? `${heading} · ${compactSetting}` : undefined}>{heading}</Text>
            <Text className="text-xs text-muted-foreground">{`Orders: ${filtered.length}`}</Text>
          </View>
          <Input accessibilityLabel="Search orders" placeholder="Search by work order, site or equipment" value={query} onChangeText={setQuery} />
          <View className="flex-row gap-2">
            <Button variant="outline" size="sm" accessibilityLabel="Back to top" onPress={() => jump(0)}>Back to top</Button>
            <Button variant="outline" size="sm" accessibilityLabel="Jump to middle" onPress={() => jump(Math.floor(filtered.length / 2))}>Jump to middle</Button>
          </View>
        </View>
        {legend ? (
          <LegendList {...listProps} ref={legendRef} recycleItems getItemType={orderKind} getFixedItemSize={orderHeight}
            drawDistance={drawDistance} maintainVisibleContentPosition={false} />
        ) : (
          <FlatList {...listProps} ref={flatRef} getItemLayout={getItemLayout} initialNumToRender={8}
            maxToRenderPerBatch={12} updateCellsBatchingPeriod={16} windowSize={windowSize} removeClippedSubviews />
        )}
      </View>
    </SafeAreaView>
  );
}
