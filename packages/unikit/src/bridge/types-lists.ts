import type { ComponentType, ReactElement, ReactNode } from "react";
import type { ScrollViewProps, ViewProps } from "./types";

export type SectionListSection<T = unknown> = {
  title?: string;
  data: readonly T[];
};

export type SectionListRenderItemInfo<T> = {
  item: T;
  index: number;
  section: SectionListSection<T>;
};

export type SectionListNode = ReactElement | ComponentType<Record<string, never>> | null;

export type SectionListProps<T = unknown> = Omit<
  ScrollViewProps,
  "children" | "horizontal" | "pagingEnabled" | "onScroll"
> & {
  sections: ReadonlyArray<SectionListSection<T>>;
  renderItem: (info: SectionListRenderItemInfo<T>) => ReactNode;

  keyExtractor?: (item: T, index: number) => string;
  renderSectionHeader?: (info: { section: SectionListSection<T> }) => ReactNode;

  stickySectionHeadersEnabled?: boolean;
  windowSize?: number;
  ListHeaderComponent?: SectionListNode;
  ListEmptyComponent?: SectionListNode;
  ListFooterComponent?: SectionListNode;
};

export type SectionListComponent = <T>(
  props: SectionListProps<T>,
) => ReactElement | null;

export type KeyboardAvoidingViewProps = ViewProps & {
  behavior?: "height" | "position" | "padding";
  keyboardVerticalOffset?: number;
};

export type KeyboardAvoidingViewComponent = (
  props: KeyboardAvoidingViewProps,
) => ReactElement | null;
