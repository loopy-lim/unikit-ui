import { cloneElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { requireNativeView, requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { Pressable, View, type BridgeKeyEvent } from "@unikit-bridge/ui/primitives";

type Key = Pick<BridgeKeyEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;
type KeyEvent = { nativeEvent: Key };
type Handlers = {
  onKeyDown?: (key: BridgeKeyEvent) => void;
  onKeyUp?: (key: BridgeKeyEvent) => void;
  onFocus?: () => void;
  onBlur?: () => void;
};

type NativeProps = {
  capturedKeys: readonly string[];
  captureShiftTab?: boolean;
  autoFocus?: boolean;
  onHardwareKeyDown?: (event: KeyEvent) => void;
  onHardwareKeyUp?: (event: KeyEvent) => void;
  onHardwareFocus?: () => void;
  onHardwareBlur?: () => void;
  children: ReactNode;
};

const moduleName = "UnikitHardwareKeys";
const NativeHost = Platform.OS === "ios" && requireOptionalNativeModule(moduleName)
  ? requireNativeView<NativeProps>(moduleName)
  : null;

export const hasIosHardwareKeys = NativeHost !== null;

const receiveKey = (handler: Handlers["onKeyDown"]) => handler
  ? ({ nativeEvent }: KeyEvent) => {
      queueMicrotask(() => handler({ ...nativeEvent, preventDefault: () => {} }));
    }
  : undefined;

function SdkHardwareKeyHost({
  keys,
  captureShiftTab,
  autoFocus,
  children,
}: {
  keys: readonly string[];
  captureShiftTab?: boolean;
  autoFocus?: boolean;
  children: ReactElement<Handlers>;
}) {
  if (!NativeHost) return children;
  const { onKeyDown, onKeyUp, onFocus, onBlur } = children.props;
  return (
    <NativeHost
      capturedKeys={keys}
      captureShiftTab={captureShiftTab}
      autoFocus={autoFocus}
      onHardwareKeyDown={receiveKey(onKeyDown)}
      onHardwareKeyUp={receiveKey(onKeyUp)}
      onHardwareFocus={onFocus}
      onHardwareBlur={onBlur}
    >
      {cloneElement(children, { onKeyDown: undefined, onKeyUp: undefined, onFocus: undefined, onBlur: undefined })}
    </NativeHost>
  );
}

type RoutedKeys = Pick<Handlers, "onKeyUp"> & { keys: readonly string[] };

export function HardwareKeyPressable({
  keys,
  captureShiftTab,
  autoFocus,
  ...props
}: ComponentProps<typeof Pressable> & RoutedKeys & { autoFocus?: boolean; captureShiftTab?: boolean }) {
  return (
    <SdkHardwareKeyHost keys={keys} captureShiftTab={captureShiftTab} autoFocus={autoFocus}>
      <Pressable {...props} />
    </SdkHardwareKeyHost>
  );
}

export function HardwareKeyView({ keys, autoFocus, ...props }: ComponentProps<typeof View> & RoutedKeys & { autoFocus?: boolean }) {
  return (
    <SdkHardwareKeyHost keys={keys} autoFocus={autoFocus}>
      <View {...props} />
    </SdkHardwareKeyHost>
  );
}
