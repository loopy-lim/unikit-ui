import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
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
  ChevronUpIcon,
  Platform,
  Pressable,
  ScrollView,
  Select as BridgeSelect,
  SelectOption,
  Text,
  View,
  type BridgeKeyEvent,
  type BridgePressableRef,
  type BridgeTextRef,
  type BridgeSelectRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { cva } from "class-variance-authority";

import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import type { OverlayAlign, OverlayPlacement } from "../../lib/overlay";
import {
  composeMenuItemFocus,
  composeMenuItemHoverIn,
  composeMenuNavKeyDown,
  MenuNavContext,
  useMenuItemRef,
  useMenuNav,
  useMenuNavContext,
} from "../../lib/menu-nav";
import { cn } from "../../lib/utils";import {
  SelectContext,
  textOfChildren,
  useSelectContext,
  wrapTextChildren,
  type SelectContextValue,
} from "./shared";
import { collectItemLabels } from "./parts";

export type SelectProps = ViewProps & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;

  disabled?: boolean;

  name?: string;

  required?: boolean;
};

export const Select = forwardRef<BridgeViewRef, SelectProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      open,
      defaultOpen,
      onOpenChange,
      disabled,
      name,
      required,
      children,
      ...props
    },
    ref,
  ) => {

    const [internalValue, setInternalValue] = useState(defaultValue ?? "");
    const current = value ?? internalValue;
    const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
    const isOpen = open ?? internalOpen;
    const stateRef = useRef({ open, isOpen, onOpenChange, value, current, onValueChange });
    stateRef.current = { open, isOpen, onOpenChange, value, current, onValueChange };
    const setOpen = useCallback((next: boolean) => {
      const state = stateRef.current;
      if (state.open === undefined) setInternalOpen(next);
      if (next !== state.isOpen) state.onOpenChange?.(next);
    }, []);
    const setValue = useCallback(
      (next: string) => {
        const state = stateRef.current;
        if (state.value === undefined) setInternalValue(next);
        if (next !== state.current) state.onValueChange?.(next);
        setOpen(false);
      },
      [setOpen],
    );

    const [runtimeLabels, setRuntimeLabels] = useState<
      Record<string, string>
    >(() => Object.create(null));
    const registerLabel = useCallback((itemValue: string, label: string) => {
      setRuntimeLabels((prev) =>
        prev[itemValue] === label
          ? prev
          : { ...prev, [itemValue]: label },
      );
    }, []);
    const staticLabels = useMemo(() => {
      const labels = Object.create(null) as Record<string, string>;
      collectItemLabels(children, labels);
      return labels;
    }, [children]);
    const labelOf = useCallback(
      (itemValue: string) =>
        runtimeLabels[itemValue] ?? staticLabels[itemValue] ?? itemValue,
      [runtimeLabels, staticLabels],
    );

    const mirrorOptions = useMemo(
      () => ({ ...staticLabels, ...runtimeLabels }),
      [staticLabels, runtimeLabels],
    );
    const formSelectRef = useRef<BridgeSelectRef | null>(null);
    useEffect(() => {
      if (Platform.OS !== "web" || !name) return;
      const selectEl = formSelectRef.current as HTMLSelectElement | null;
      if (!selectEl) return;
      for (const option of Array.from(selectEl.options)) option.defaultSelected = option.value === (defaultValue ?? "");
      selectEl.value = stateRef.current.current;
    }, [defaultValue, mirrorOptions, name]);
    useEffect(() => {
      if (Platform.OS !== "web" || !name) return;
      const selectEl = formSelectRef.current as HTMLSelectElement | null;
      const form = selectEl?.form;
      if (!selectEl || !form) return;
      const handleReset = (event: Event) => {
        queueMicrotask(() => {
          if (event.defaultPrevented) return;
          selectEl.value = stateRef.current.current;
          setValue(defaultValue ?? "");
        });
      };
      form.addEventListener("reset", handleReset);
      return () => form.removeEventListener("reset", handleReset);
    }, [defaultValue, name, setValue]);

    const contextValue = useMemo<SelectContextValue>(
      () => ({
        open: isOpen,
        setOpen,
        value: current,
        setValue,
        disabled: disabled ?? false,
        name,
        required,
        registerLabel,
        labelOf,
      }),
      [isOpen, setOpen, current, setValue, disabled, name, required, registerLabel, labelOf],
    );

    return (
      <Popover ref={ref} open={isOpen} onOpenChange={setOpen} {...props}>
        <SelectContext.Provider value={contextValue}>
          {children}
          {

                                                      }
          {name && Platform.OS === "web" ? (
            <BridgeSelect
              ref={formSelectRef}
              className="sr-only"
              value={current}
              name={name}
              required={required}
              disabled={disabled}
              tabIndex={-1}
              ariaHidden
              onValueChange={setValue}
            >
              {

                                        }
              {mirrorOptions[""] === undefined && (
                <SelectOption value={""}>{""}</SelectOption>
              )}
              {Object.entries(mirrorOptions).map(([itemValue, label]) => (
                <SelectOption key={itemValue} value={itemValue}>
                  {label}
                </SelectOption>
              ))}
            </BridgeSelect>
          ) : null}
        </SelectContext.Provider>
      </Popover>
    );
  },
);
Select.displayName = "Select";
