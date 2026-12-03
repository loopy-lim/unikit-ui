import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  Animated,
  useAnimatedValue,
  Modal as RNModal,
  Pressable as RNPressable,
  StyleSheet,
  View as RNView,
} from "react-native";

import { cn } from "../lib/utils";
import type { PortalHostProps, PortalProps } from "./types";
import {
  EASE_IN_CUBIC,
  EASE_OUT_EXPO,
  MODAL_EXIT_WAIT_MS,
  PortalPhaseContext,
  useMotionDriver,
  useReducedMotionNative,
} from "./native-motion";
import type { OverlayMotionPhase } from "./motion-registry";

type PortalEntry = [id: string, node: ReactNode];
type PortalHostStore = {
  set: (id: string, node: ReactNode) => void;
  remove: (id: string) => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PortalEntry[];
};

function createPortalHostStore(): PortalHostStore {
  const entries = new Map<string, ReactNode>();
  let snapshot: PortalEntry[] = [];
  const listeners = new Set<() => void>();
  const notify = () => {
    snapshot = Array.from(entries.entries());
    listeners.forEach((listener) => listener());
  };
  return {
    set: (id, node) => {
      entries.set(id, node);
      notify();
    },
    remove: (id) => {
      if (entries.delete(id)) notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
  };
}

const PortalHostContext = createContext<PortalHostStore | null>(null);

function PortalOutlet({ store }: { store: PortalHostStore }) {
  const entries = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  if (entries.length === 0) return null;
  return (
    <RNView pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {entries.map(([id, node]) => (
        <Fragment key={id}>{node}</Fragment>
      ))}
    </RNView>
  );
}

const PORTAL_HOST_ROOT_STYLE = { flex: 1 } as const;

const PortalHost = ({ children }: PortalHostProps) => {
  const storeRef = useRef<PortalHostStore | null>(null);
  if (storeRef.current === null) {
    storeRef.current = createPortalHostStore();
  }
  const store = storeRef.current;
  return (
    <PortalHostContext.Provider value={store}>
      <RNView style={PORTAL_HOST_ROOT_STYLE}>
        {children}
        <PortalOutlet store={store} />
      </RNView>
    </PortalHostContext.Provider>
  );
};

function CoreMotionBackdrop({
  className,
  phase,
  reducedMotion,
}: {
  className?: string;
  phase: OverlayMotionPhase;
  reducedMotion: boolean;
}) {
  const opacity = useAnimatedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(phase === "enter" ? 1 : 0);
      return;
    }
    if (phase === "enter") {
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: EASE_OUT_EXPO,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: EASE_IN_CUBIC,
        useNativeDriver: true,
      }).start();
    }
  }, [phase, reducedMotion, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      className={className}
      style={[StyleSheet.absoluteFill, { opacity }] as never}
    />
  );
}

const Portal = ({
  children,
  visible,
  onBackdropPress,
  onRequestClose,
  backdropClassName,
  modal = true,
}: PortalProps) => {
  const hostStore = useContext(PortalHostContext);
  const reducedMotion = useReducedMotionNative();
  const driver = useMotionDriver();
  const portalId = useId();
  const [rendered, setRendered] = useState(visible);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldRender = visible || rendered;
  const phase: OverlayMotionPhase = visible ? "enter" : "exit";

  useLayoutEffect(() => {
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (visible) {
      if (!rendered) setRendered(true);
      return;
    }
    if (!rendered) return;
    if (reducedMotion) {
      setRendered(false);
      return;
    }
    exitTimerRef.current = setTimeout(() => {
      exitTimerRef.current = null;
      setRendered(false);
    }, MODAL_EXIT_WAIT_MS);
    return () => {
      if (exitTimerRef.current !== null) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [visible, rendered, reducedMotion]);

  const hostedNode = useMemo(
    () =>
      !modal && hostStore && shouldRender ? (
        <PortalPhaseContext.Provider value={phase}>
          <RNView
            pointerEvents="box-none"
            className={cn("absolute inset-0", backdropClassName)}
          >
            {children}
          </RNView>
        </PortalPhaseContext.Provider>
      ) : null,
    [modal, hostStore, shouldRender, phase, backdropClassName, children],
  );

  useLayoutEffect(() => {
    if (modal || !hostStore) return;
    if (hostedNode) {
      hostStore.set(portalId, hostedNode);
    } else {
      hostStore.remove(portalId);
    }
    return () => {
      hostStore.remove(portalId);
    };
  }, [modal, hostStore, portalId, hostedNode]);

  if (!shouldRender) return null;
  if (!modal) {
    if (hostStore) return null;
    return (
      <PortalPhaseContext.Provider value={phase}>
        <RNView
          pointerEvents="box-none"
          className={cn("absolute inset-0", backdropClassName)}
        >
          {children}
        </RNView>
      </PortalPhaseContext.Provider>
    );
  }

  const BackdropComp = driver?.Backdrop;

  return (
    <RNModal
      visible={shouldRender}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <PortalPhaseContext.Provider value={phase}>
        <RNView className="flex-1">
          {backdropClassName ? (
            BackdropComp ? (
              <BackdropComp
                className={backdropClassName}
                phase={phase}
                reducedMotion={reducedMotion}
              />
            ) : (
              <CoreMotionBackdrop
                className={backdropClassName}
                phase={phase}
                reducedMotion={reducedMotion}
              />
            )
          ) : null}
          {onBackdropPress ? (
            <RNPressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              style={StyleSheet.absoluteFill}
              onPress={onBackdropPress}
            />
          ) : null}
          {children}
        </RNView>
      </PortalPhaseContext.Provider>
    </RNModal>
  );
};

export { Portal, PortalHost };
