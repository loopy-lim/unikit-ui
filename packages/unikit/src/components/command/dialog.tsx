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
import { Dialog, DialogContent, type DialogProps } from "../dialog";import { CommandDialogContext, useCommandContext } from "./shared";

export type CommandDialogProps = DialogProps & {

  title?: string;

  description?: string;
  className?: string;
  showCloseButton?: boolean;
};

export const CommandDialog = forwardRef<BridgeViewRef, CommandDialogProps>(
  (
    {
      title = "Command Palette",
      description: _description,
      className,
      showCloseButton = true,
      children,
      ...props
    },
    ref,
  ) => {
    const dialogContext = useMemo(
      () => ({ inDialog: true, showCloseButton }),
      [showCloseButton],
    );
    return (
      <Dialog {...props}>
        <DialogContent
          ref={ref}

          accessibilityLabel={title}
          className={cn("gap-0 overflow-hidden p-0", className)}
          showCloseButton={showCloseButton}
        >
          <CommandDialogContext.Provider value={dialogContext}>
            {children}
          </CommandDialogContext.Provider>
        </DialogContent>
      </Dialog>
    );
  },
);
CommandDialog.displayName = "CommandDialog";
