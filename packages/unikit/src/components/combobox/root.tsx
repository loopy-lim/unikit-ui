import {
  Children,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  Pressable,
  Text,
  View,
  XIcon,
  type BridgePressableRef,
  type BridgeScrollViewRef,
  type BridgeTextRef,
  type BridgeTextInputRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type TextInputProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  type CommandGroupProps,
  type CommandListProps,
} from "../command";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import type { OverlayAlign, OverlayPlacement } from "../../lib/overlay";
import { cn } from "../../lib/utils";import {
  ComboboxContext,
  useComboboxContext,
  type ComboboxContextValue,
  textValueOf,
  wrapTextChildren,
  TRIGGER_RESET_CLASSES,
} from "./shared";

export type ComboboxProps = ViewProps & {

  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;

  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;

  multiple?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const Combobox = forwardRef<BridgeViewRef, ComboboxProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      values,
      defaultValues,
      onValuesChange,
      multiple = false,
      open,
      defaultOpen,
      onOpenChange,
      className,
      children,
      ...props
    },
    ref,
  ) => {

    const [internalValue, setInternalValue] = useState<string | null>(
      defaultValue ?? null,
    );
    const selectedValue = value !== undefined ? value : internalValue;
    const [internalValues, setInternalValues] = useState<string[]>(
      defaultValues ?? [],
    );
    const selectedValues = values !== undefined ? values : internalValues;
    const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
    const isOpen = open ?? internalOpen;
    const [anchorWidth, setAnchorWidthState] = useState<number | null>(null);
    const setAnchorWidth = useCallback((w: number) => {
      const next = Math.round(w);
      if (next <= 0) return;
      setAnchorWidthState((prev) => (prev === next ? prev : next));
    }, []);

    const stateRef = useRef({
      multiple,
      value,
      selectedValue,
      onValueChange,
      values,
      selectedValues,
      onValuesChange,
      open,
      isOpen,
      onOpenChange,
    });
    stateRef.current = {
      multiple,
      value,
      selectedValue,
      onValueChange,
      values,
      selectedValues,
      onValuesChange,
      open,
      isOpen,
      onOpenChange,
    };

    const setOpen = useCallback((next: boolean) => {
      const state = stateRef.current;
      if (state.open === undefined) setInternalOpen(next);
      if (next !== state.isOpen) state.onOpenChange?.(next);
    }, []);

    const labelRegistry = useRef(new Map<string, string>());
    const [, setRegistryVersion] = useState(0);
    const registerItem = useCallback((itemValue: string, label: string) => {
      if (labelRegistry.current.get(itemValue) === label) return;
      labelRegistry.current.set(itemValue, label);
      setRegistryVersion((version) => version + 1);
    }, []);

    const commitItem = useCallback(
      (itemValue: string) => {
        const state = stateRef.current;
        if (state.multiple) {
          const next = state.selectedValues.includes(itemValue)
            ? state.selectedValues.filter((entry) => entry !== itemValue)
            : [...state.selectedValues, itemValue];
          if (state.values === undefined) setInternalValues(next);
          state.onValuesChange?.(next);
          return;
        }
        if (itemValue !== state.selectedValue) {
          if (state.value === undefined) setInternalValue(itemValue);
          state.onValueChange?.(itemValue);
        }
        setOpen(false);
      },
      [setOpen],
    );

    const removeValue = useCallback((itemValue: string) => {
      const state = stateRef.current;
      if (state.multiple) {
        if (!state.selectedValues.includes(itemValue)) return;
        const next = state.selectedValues.filter((entry) => entry !== itemValue);
        if (state.values === undefined) setInternalValues(next);
        state.onValuesChange?.(next);
        return;
      }
      if (state.selectedValue !== itemValue) return;
      if (state.value === undefined) setInternalValue(null);
      state.onValueChange?.("");
    }, []);

    const clear = useCallback(() => {
      const state = stateRef.current;
      if (state.multiple) {
        if (state.selectedValues.length === 0) return;
        if (state.values === undefined) setInternalValues([]);
        state.onValuesChange?.([]);
      } else {
        if (state.selectedValue == null) return;
        if (state.value === undefined) setInternalValue(null);
        state.onValueChange?.("");
      }
    }, []);

    const contextValue = useMemo<ComboboxContextValue>(
      () => ({
        multiple,
        value: selectedValue,
        values: selectedValues,
        commitItem,
        removeValue,
        clear,
        open: isOpen,
        setOpen,
        registerItem,
        labels: labelRegistry.current,
        anchorWidth,
        setAnchorWidth,
      }),
      [
        multiple,
        selectedValue,
        selectedValues,
        commitItem,
        removeValue,
        clear,
        isOpen,
        setOpen,
        registerItem,
        anchorWidth,
        setAnchorWidth,
      ],
    );

    return (
      <ComboboxContext.Provider value={contextValue}>
        <Popover open={isOpen} onOpenChange={setOpen}>
          {

                                   }
          <Command
            ref={ref}
            className={cn(
              "h-auto w-auto overflow-visible rounded-none bg-transparent",
              className,
            )}
            {...props}
          >
            {children}
          </Command>
        </Popover>
      </ComboboxContext.Provider>
    );
  },
);
Combobox.displayName = "Combobox";
