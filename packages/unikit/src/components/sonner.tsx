import {
  forwardRef,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  InfoIcon,
  Loader2Icon,
  LoopRotate,
  Portal,
  Pressable,
  Text,
  View,
  XCircleIcon,
  XIcon,
  createMotionValue,
  motionAdd,
  motionMap,
  motionMultiply,
  useDrag,
  type BridgeDragEvent,
  type BridgeViewRef,
  type DragTrack,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { cva } from "class-variance-authority";

import { cn } from "../lib/utils";

export type ToastVariant =
  | "default"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "loading";

export type ToastOptions = {

  description?: string;

  duration?: number;
};

type ToastItem = {
  id: number;
  title: string;
  variant: ToastVariant;
  description?: string;

  duration?: number;
};

let toasts: ToastItem[] = [];
let toastCounter = 0;
const listeners = new Set<() => void>();

const EMPTY_TOASTS: ToastItem[] = [];

const emit = () => {
  listeners.forEach((listener) => listener());
};

const dismissToast = (id: number) => {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
};

const updateToast = (id: number, patch: Partial<Omit<ToastItem, "id">>) => {
  toasts = toasts.map((toast) => (toast.id === id ? { ...toast, ...patch } : toast));
  emit();
};

const createToast = (
  title: string,
  variant: ToastVariant,
  options?: ToastOptions,
): number => {
  toastCounter += 1;
  const id = toastCounter;
  toasts = [
    ...toasts,
    {
      id,
      title,
      variant,
      description: options?.description,
      duration: options?.duration,
    },
  ];
  emit();
  return id;
};

function toast(message: string, options?: ToastOptions): number;
function toast(options: ToastOptions & { title?: string }): number;
function toast(
  messageOrOptions: string | (ToastOptions & { title?: string }),
  maybeOptions?: ToastOptions,
): number {
  if (typeof messageOrOptions === "string") {
    return createToast(messageOrOptions, "default", maybeOptions);
  }
  const { title, ...rest } = messageOrOptions;
  return createToast(title ?? "", "default", rest);
}

toast.success = (message: string, options?: ToastOptions) =>
  createToast(message, "success", options);
toast.error = (message: string, options?: ToastOptions) =>
  createToast(message, "error", options);
toast.warning = (message: string, options?: ToastOptions) =>
  createToast(message, "warning", options);
toast.info = (message: string, options?: ToastOptions) =>
  createToast(message, "info", options);
toast.loading = (message: string, options?: ToastOptions) =>
  createToast(message, "loading", { ...options, duration: options?.duration ?? Infinity });

toast.dismiss = (id?: number) => {
  if (id === undefined) {
    toasts = [];
  } else {
    toasts = toasts.filter((toast) => toast.id !== id);
  }
  emit();
};

toast.promise = <T,>(
  promise: Promise<T>,
  config: {
    loading?: string;
    success?: string | ((data: T) => string);
    error?: string | ((error: unknown) => string);
  },
): Promise<T> => {
  const id = createToast(config.loading ?? "", "loading", { duration: Infinity });
  promise
    .then((data) => {
      const message =
        typeof config.success === "function" ? config.success(data) : config.success;
      updateToast(id, {
        variant: "success",
        ...(message !== undefined ? { title: message } : {}),

        duration: undefined,
      });
    })
    .catch((error: unknown) => {
      const message =
        typeof config.error === "function" ? config.error(error) : config.error;
      updateToast(id, {
        variant: "error",
        ...(message !== undefined ? { title: message } : {}),
        duration: undefined,
      });
    });
  return promise;
};

export { toast };

export type ToasterProps = ViewProps & {
  insets?: Partial<Record<"top" | "right" | "bottom" | "left", number>>;
  position?:
    | "top-left"
    | "top-center"
    | "top-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";

  richColors?: boolean;

  closeButton?: boolean;

  duration?: number;
};

const POSITION_CLASSES: Record<NonNullable<ToasterProps["position"]>, string> = {
  "top-left": "items-start justify-start",
  "top-center": "items-center justify-start",
  "top-right": "items-end justify-start",
  "bottom-left": "items-start justify-end",
  "bottom-center": "items-center justify-end",
  "bottom-right": "items-end justify-end",
};

function ToastIcon({
  variant,
  className,
}: {
  variant: ToastVariant;
  className?: string;
}) {
  switch (variant) {
    case "success":
      return <CheckCircle2Icon className={className} />;
    case "error":
      return <XCircleIcon className={className} />;
    case "warning":
      return <AlertCircleIcon className={className} />;
    case "info":
      return <InfoIcon className={className} />;
    case "loading":
      return (
        <LoopRotate>
          <Loader2Icon className={cn(className, "web:animate-spin")} />
        </LoopRotate>
      );
    default:
      return null;
  }
}

const subscribeToasts = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getClientToasts = () => toasts;
const getServerToasts = () => EMPTY_TOASTS;
const FIXED_WRAPPER_STYLE = { position: "fixed", left: 0, top: 0, right: 0, bottom: 0 } as const;

const toastCardVariants = cva(
  "pointer-events-auto relative flex-row items-start gap-3 rounded-lg border bg-popover px-4 py-3 shadow-lg unikit-toast-in web:max-w-sm",
  {
    variants: {
      rich: {
        true: "",
        false: "",
      },
      variant: {
        default: "",

        success: "",
        error: "",
        warning: "",
        info: "",
        loading: "",
      },
    },
    compoundVariants: [
      {
        rich: true,
        variant: "success",
        class: "border-emerald-600 bg-emerald-600",
      },
      { rich: true, variant: "error", class: "border-red-600 bg-red-600" },
      { rich: true, variant: "warning", class: "border-amber-500 bg-amber-500" },
      { rich: true, variant: "info", class: "border-sky-500 bg-sky-500" },
    ],
    defaultVariants: {
      rich: false,
      variant: "default",
    },
  },
);

const toastOpacityOf = (dragged: number): number =>
  Math.max(TOAST_FADE_MIN, 1 - Math.abs(dragged) / TOAST_FADE_RANGE);

type ToastCardProps = {
  toastItem: ToastItem;
  position: NonNullable<ToasterProps["position"]>;
  richColors: boolean;
  closeButton: boolean;
  defaultDuration: number;
};

const TOAST_RUBBER_BAND = 0.2;
const TOAST_RESTRAINT = 8000;
const TOAST_FADE_RANGE = 160;
const TOAST_FADE_MIN = 0.35;
const TOAST_FADE_FULL_AT = TOAST_FADE_RANGE * (1 - TOAST_FADE_MIN);
const TOAST_SNAP_MS = 200;

const TOAST_TRACK_DOWN: DragTrack = {
  axis: "y",
  map: {
    inputRange: [-TOAST_RESTRAINT, 0, TOAST_RESTRAINT],
    outputRange: [-TOAST_RESTRAINT * TOAST_RUBBER_BAND, 0, TOAST_RESTRAINT],
  },
};
const TOAST_TRACK_UP: DragTrack = {
  axis: "y",
  map: {
    inputRange: [-TOAST_RESTRAINT, 0, TOAST_RESTRAINT],
    outputRange: [-TOAST_RESTRAINT, 0, TOAST_RESTRAINT * TOAST_RUBBER_BAND],
  },
};

function ToastCard({
  toastItem,
  position,
  richColors,
  closeButton,
  defaultDuration,
}: ToastCardProps) {
  const upward = position.startsWith("top");
  const settle = useMemo(() => createMotionValue(0), []);
  const fade = useMemo(() => createMotionValue(1), []);
  const { dragHandlers, offset } = useDrag({
    track: upward ? TOAST_TRACK_UP : TOAST_TRACK_DOWN,
    onEnd: (event?: BridgeDragEvent) => {
      const dy = event?.dy ?? offset?.get() ?? 0;
      const vy = event?.vy ?? 0;
      const primary = upward ? -dy : dy;
      const primaryV = upward ? -vy : vy;
      settle.set(offset?.get() ?? 0);
      fade.set(offset ? toastOpacityOf(offset.get()) : 1);
      if (primary > 48 || (primaryV > 0.45 && primary > 16)) {
        dismissToast(toastItem.id);
      } else {
        settle.animateTo(0, { durationMs: TOAST_SNAP_MS });
        fade.animateTo(1, { durationMs: TOAST_SNAP_MS });
      }
    },
  });
  const dragged = useMemo(
    () => (offset ? motionAdd(settle, offset) : settle),
    [settle, offset],
  );
  const draggedOpacity = useMemo(
    () =>
      offset
        ? motionMultiply(
            fade,
            motionMap(
              motionAdd(
                offset,
                motionMultiply(
                  motionMap(
                    offset,
                    [-TOAST_RESTRAINT, 0, TOAST_RESTRAINT],
                    [TOAST_RESTRAINT, 0, 0],
                  ),
                  2,
                ),
              ),
              [0, TOAST_FADE_FULL_AT, TOAST_FADE_RANGE],
              [1, TOAST_FADE_MIN, TOAST_FADE_MIN],
            ),
          )
        : fade,
    [fade, offset],
  );

  const duration = toastItem.duration ?? defaultDuration;
  useEffect(() => {
    if (!Number.isFinite(duration)) return;
    const timer = setTimeout(() => dismissToast(toastItem.id), duration);
    return () => clearTimeout(timer);
  }, [toastItem.id, toastItem.variant, toastItem.description, duration]);

  const colored = richColors && toastItem.variant !== "default" && toastItem.variant !== "loading";

  const titleColor = colored ? "text-white" : "text-popover-foreground";
  const descriptionColor = colored ? "text-white/80" : "text-muted-foreground";

  return (
    <View
      accessibilityRole={toastItem.variant === "error" || toastItem.variant === "warning" ? "alert" : "status"}
      className={cn(
        "w-full",
        toastCardVariants({ rich: richColors, variant: toastItem.variant }),
      )}
      style={{ translateY: dragged, opacity: draggedOpacity }}
      {...(dragHandlers as ViewProps)}
    >
      <View pointerEvents="none" className="flex min-w-0 flex-1 flex-row items-start gap-3">
        {toastItem.variant !== "default" && (
          <View aria-hidden className="shrink-0 pt-0.5">
            <ToastIcon
              variant={toastItem.variant}
              className={cn("size-4", colored ? "text-white" : "text-foreground")}
            />
          </View>
        )}
        <View className="min-w-0 flex-1 flex-col gap-1">
          {toastItem.title !== "" && (
            <Text className={cn("font-sans text-sm font-semibold", titleColor)}>
              {toastItem.title}
            </Text>
          )}
          {toastItem.description && (
            <Text className={cn("font-sans text-xs", descriptionColor)}>
              {toastItem.description}
            </Text>
          )}
        </View>
      </View>
      {closeButton && (
        <Pressable
          accessibilityLabel="닫기"
          onPress={() => dismissToast(toastItem.id)}
          className="shrink-0 rounded-xs p-1"
        >
          <XIcon className={cn("size-3.5", titleColor)} />
        </Pressable>
      )}
    </View>
  );
}

const Toaster = forwardRef<BridgeViewRef, ToasterProps>(
  (
    {
      position = "bottom-right",
      richColors = false,
      closeButton = false,
      duration = 4000,
      className,
      style,
      insets,
      children,
      ...props
    },
    ref,
  ) => {
    const currentToasts = useSyncExternalStore(
      subscribeToasts,
      getClientToasts,
      getServerToasts,
    );

    return (

      <Portal visible={currentToasts.length > 0} modal={false}>
        {
                                             }
        <View
          ref={ref}
          pointerEvents="box-none"
          className={cn(
            "gap-2 p-4 web:z-50",
            POSITION_CLASSES[position],
            className,
          )}
          style={{ ...FIXED_WRAPPER_STYLE, ...insets, ...style }}
          {...props}
        >
          {currentToasts.map((toastItem) => (
            <ToastCard
              key={toastItem.id}
              toastItem={toastItem}
              position={position}
              richColors={richColors}
              closeButton={closeButton}
              defaultDuration={duration}
            />
          ))}
          {children}
        </View>
      </Portal>
    );
  },
);
Toaster.displayName = "Toaster";

export { Toaster };
