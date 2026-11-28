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
  CommandDialogContext,
  CommandContext,
  CommandGroupContext,
  matchesFilter,
  textValueOf,
  useCommandContext,
  type CommandItemMeta,
} from "./shared";

export type CommandInputProps = Omit<
  TextInputProps,
  "value" | "defaultValue" | "onChangeText"
> & {

  className?: string;

  onValueChange?: (search: string) => void;
};

export const CommandInput = forwardRef<BridgeTextInputRef, CommandInputProps>(
  (
    {
      className,
      placeholder,
      editable,
      disabled,
      autoFocus,
      inputMode,
      onKeyDown,
      onValueChange,
      ...props
    },
    ref,
  ) => {
    const command = useCommandContext("CommandInput");
    const dialog = useContext(CommandDialogContext);

    const comboboxAria: {
      "aria-expanded": boolean;
      "aria-controls": string;
    } = {
      "aria-expanded": true,
      "aria-controls": command.listId,
    };
    return (
      <View
        accessibilityRole="combobox"
        {...comboboxAria}
        className={cn(

          "flex-none flex-row items-center gap-2 border-b border-border px-3",
          dialog?.inDialog ? "h-12" : "h-9",
          dialog?.inDialog && dialog.showCloseButton && "pr-12",
          className,
        )}
      >

        <SearchIcon className="size-4 shrink-0 text-popover-foreground opacity-50" />
        <TextInput
          {...props}
          ref={ref}
          value={command.filter}
          onChangeText={(text) => {
            command.setFilter(text);
            onValueChange?.(text);
          }}
          onKeyDown={(event) => {
            command.handleKeyDown(event);
            onKeyDown?.(event);
          }}
          placeholder={placeholder}
          editable={disabled ? false : editable}
          disabled={disabled}
          aria-disabled={disabled ? true : undefined}
          autoFocus={autoFocus}
          inputMode={inputMode ?? "search"}
          className="h-full flex-1 font-sans text-sm text-popover-foreground placeholder:text-muted-foreground web:outline-none disabled:opacity-50"
        />
      </View>
    );
  },
);
CommandInput.displayName = "CommandInput";

export type CommandListProps = ScrollViewProps;

export const CommandList = forwardRef<BridgeScrollViewRef, CommandListProps>(
  ({ className, children, nativeID, ...props }, ref) => {
    const command = useCommandContext("CommandList");
    const dialog = useContext(CommandDialogContext);
    return (
      <ScrollView
        ref={ref}
        accessibilityRole="listbox"
        nativeID={nativeID ?? command.listId}
        className={cn(
          "max-h-72 web:scroll-py-1",
          dialog?.inDialog && "pb-1",
          className,
        )}
        {...props}
      >
        {children}
      </ScrollView>
    );
  },
);
CommandList.displayName = "CommandList";

export type CommandEmptyProps = ViewProps;

export const CommandEmpty = forwardRef<BridgeViewRef, CommandEmptyProps>(
  ({ className, children, ...props }, ref) => {
    const command = useCommandContext("CommandEmpty");
    const hasMatch = command.items.some((item) =>
      matchesFilter(
        command.filter,
        command.shouldFilter,
        item.value,
        item.keywords,
      ),
    );

    if (hasMatch || command.version === 0) return null;
    return (
      <View ref={ref} className={cn("py-6", className)} {...props}>

        <Text className="text-center font-sans text-sm text-popover-foreground">
          {children}
        </Text>
      </View>
    );
  },
);
CommandEmpty.displayName = "CommandEmpty";

export type CommandGroupProps = ViewProps & {

  heading?: ReactNode;
};

export const CommandGroup = forwardRef<BridgeViewRef, CommandGroupProps>(
  ({ heading, className, children, ...props }, ref) => {
    const command = useCommandContext("CommandGroup");
    const dialog = useContext(CommandDialogContext);
    const groupId = useId();
    const hasVisible = command.items.some(
      (item) =>
        item.groupId === groupId &&
        matchesFilter(
          command.filter,
          command.shouldFilter,
          item.value,
          item.keywords,
        ),
    );
    return (
      <CommandGroupContext.Provider value={groupId}>
        <View
          ref={ref}

          className={cn(
            "overflow-hidden",
            dialog?.inDialog ? "px-2 py-1" : "p-1",
            command.version > 0 && !hasVisible && "hidden",
            className,
          )}
          {...props}
        >
          {heading != null && (
            <Text className="px-2 py-1.5 font-sans text-xs font-medium text-muted-foreground web:whitespace-nowrap">
              {heading}
            </Text>
          )}
          {children}
        </View>
      </CommandGroupContext.Provider>
    );
  },
);
CommandGroup.displayName = "CommandGroup";

export type CommandItemProps = PressableProps & {

  value?: string;

  keywords?: string[];

  onSelect?: (value: string) => void;
  children?: ReactNode;
};

export const CommandItem = forwardRef<BridgePressableRef, CommandItemProps>(
  (
    {
      value,
      keywords,
      disabled,
      onSelect,
      onPress,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const command = useCommandContext("CommandItem");
    const dialog = useContext(CommandDialogContext);
    const groupId = useContext(CommandGroupContext);
    const id = useId();
    const resolvedValue = value ?? textValueOf(children);

    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    const keywordsRef = useRef(keywords);
    keywordsRef.current = keywords;
    const keywordsKey = keywords?.join("\0") ?? "";
    const registerItem = command.registerItem;
    useEffect(() => {
      const meta: CommandItemMeta = {
        id,
        value: resolvedValue,
        keywords: keywordsRef.current,
        disabled: disabled === true,
        groupId,
        onSelect: (selectedValue) => onSelectRef.current?.(selectedValue),
      };
      return registerItem(meta);
    }, [registerItem, id, resolvedValue, keywordsKey, disabled, groupId]);

    if (
      !matchesFilter(
        command.filter,
        command.shouldFilter,
        resolvedValue,
        keywords,
      )
    ) {
      return null;
    }

    const selected = command.activeValue === resolvedValue;

    const labelClass = cn(
      "font-sans text-sm web:select-none",
      selected ? "text-accent-foreground" : "text-popover-foreground",
    );
    const content = Children.map(children, (child) =>
      typeof child === "string" || typeof child === "number" ? (
        <Text className={labelClass}>{child}</Text>
      ) : (
        child
      ),
    );

    return (
      <Pressable
        ref={ref}
        accessibilityRole="option"
        aria-selected={selected}
        disabled={disabled}
        onPress={() => {

          command.select(resolvedValue);
          onSelect?.(resolvedValue);
          onPress?.();
        }}
        className={cn(
          "relative flex-row items-center gap-2 rounded-sm px-2 web:cursor-default web:outline-none web:select-none",
          dialog?.inDialog ? "py-3" : "py-1.5",

          selected && "bg-accent",
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >
        {content}
      </Pressable>
    );
  },
);
CommandItem.displayName = "CommandItem";

export type CommandShortcutProps = TextProps;

export const CommandShortcut = forwardRef<BridgeTextRef, CommandShortcutProps>(
  ({ className, ...props }, ref) => (
    <Text
      ref={ref}
      className={cn(
        "ml-auto font-sans text-xs tracking-widest text-muted-foreground",
        className,
      )}
      {...props}
    />
  ),
);
CommandShortcut.displayName = "CommandShortcut";

export type CommandSeparatorProps = ViewProps;

export const CommandSeparator = forwardRef<BridgeViewRef, CommandSeparatorProps>(
  ({ className, ...props }, ref) => (
    <View ref={ref} className={cn("-mx-1 h-px bg-border", className)} {...props} />
  ),
);
CommandSeparator.displayName = "CommandSeparator";
