import {
  Children,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Pressable,
  ScrollView,
  SearchIcon,
  Text,
  TextInput,
  View,
  type BridgeKeyEvent,
  type BridgePressableRef,
  type BridgeScrollViewRef,
  type BridgeTextRef,
  type BridgeTextInputRef,
  type BridgeViewRef,
  type PressableProps,
  type ScrollViewProps,
  type TextProps,
  type TextInputProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import { cn } from "../../lib/utils";
import { Dialog, DialogContent, type DialogProps } from "../dialog";import {
  CommandContext,
  filterTokens,
  indexCommandItems,
  type CommandContextValue,
  type CommandItemMeta,
} from "./shared";

export type CommandProps = ViewProps & {

  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;

  shouldFilter?: boolean;

  loop?: boolean;
};

export const Command = forwardRef<BridgeViewRef, CommandProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      shouldFilter = true,
      loop = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {

    const [internalSelected, setInternalSelected] = useState<string | null>(
      defaultValue ?? null,
    );
    const selected = value !== undefined ? value : internalSelected;
    const [filter, setInternalFilter] = useState("");

    const registry = useRef(new Map<string, CommandItemMeta>());
    const [version, setVersion] = useState(0);
    useEffect(() => {
      setVersion((v) => v + 1);
    }, []);
    const registerItem = useCallback((meta: CommandItemMeta) => {
      const existing = registry.current.get(meta.id);
      registry.current.set(meta.id, meta);
      const structuralSame =
        existing &&
        existing.value === meta.value &&
        existing.disabled === meta.disabled &&
        existing.groupId === meta.groupId &&
        existing.keywords?.join("\0") === meta.keywords?.join("\0");
      if (!structuralSame) {
        setVersion((v) => v + 1);
      }
      return () => {
        if (registry.current.delete(meta.id)) {
          setVersion((v) => v + 1);
        }
      };
    }, []);
    const tokens = useMemo(() => filterTokens(filter, shouldFilter), [filter, shouldFilter]);
    const { selectableItems, firstIndex, visibleGroups, hasMatch } = useMemo(
      () => indexCommandItems(registry.current.values(), tokens),
      [version, tokens],
    );

    const select = useCallback(
      (next: string | null) => {
        if (value === undefined) setInternalSelected(next);
        if (next !== null && next !== selected) onValueChange?.(next);
      },
      [value, selected, onValueChange],
    );

    const setFilter = useCallback(
      (next: string) => {
        setInternalFilter(next);
        if (value === undefined) setInternalSelected(null);
      },
      [value],
    );

    const activeIndex = (selected === null ? undefined : firstIndex.get(selected)) ?? 0;
    const activeItem = selectableItems[activeIndex];
    const activeValue = activeItem?.value ?? null;

    const moveSelection = useCallback(
      (direction: 1 | -1) => {
        if (selectableItems.length === 0) return;
        const next = loop
          ? (activeIndex + direction + selectableItems.length) % selectableItems.length
          : Math.min(selectableItems.length - 1, Math.max(0, activeIndex + direction));
        select(selectableItems[next].value);
      },
      [selectableItems, activeIndex, loop, select],
    );

    const handleKeyDown = useCallback(
      (event: BridgeKeyEvent) => {
        switch (event.key) {
          case "ArrowUp":
            event.preventDefault();
            moveSelection(-1);
            break;
          case "ArrowDown":
            event.preventDefault();
            moveSelection(1);
            break;
          case "Enter": {
            if (activeItem) {
              event.preventDefault();
              select(activeItem.value);
              activeItem.onSelect?.(activeItem.value);
            }
            break;
          }
          case "Escape":

            event.preventDefault();
            if (filter !== "") setFilter("");
            break;
        }
      },
      [moveSelection, activeItem, select, filter, setFilter],
    );

    const baseId = useId();
    const listId = `${baseId}-command-list`;
    const contextValue = useMemo<CommandContextValue>(
      () => ({
        filter,
        setFilter,
        tokens,
        visibleGroups,
        hasMatch,
        registerItem,
        activeValue,
        select,
        handleKeyDown,
        listId,
        version,
      }),
      [
        filter,
        setFilter,
        tokens,
        visibleGroups,
        hasMatch,
        registerItem,
        activeValue,
        select,
        handleKeyDown,
        listId,
        version,
      ],
    );
    return (
      <CommandContext.Provider value={contextValue}>
        <View
          ref={ref}
          className={cn(
            "w-full overflow-hidden rounded-md bg-popover text-popover-foreground web:h-full",
            className,
          )}
          {...props}
        >
          {children}
        </View>
      </CommandContext.Provider>
    );
  },
);
Command.displayName = "Command";
