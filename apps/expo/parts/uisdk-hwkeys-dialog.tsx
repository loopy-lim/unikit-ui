import * as React from "react";
import { Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";

import { tabs } from "@ui-sdk/core/tabs";
import { radioGroup } from "@ui-sdk/core/radio";
import { slider as sliderPrimitive } from "@ui-sdk/core/slider";
import { dialog as dialogPrimitive } from "@ui-sdk/core/dialog";
import {
  SdkDocument,
  dispatchSdkDocumentEvent,
  dispatchSdkWindowEvent,
  fireSdkEvent,
  installSdkEventGlobals,
  sdkKeyHostProps,
  setSdkElementFocusMode,
  setSdkElementPopupMode,
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

installSdkEventGlobals();

import { sendKeyPair } from "./uisdk-hwkeys-shared";
import { HardwareKeyPressable, HardwareKeyView, hasIosHardwareKeys } from "./uisdk-hwkeys-host";

const sliderKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
const dialogKeys = ["Tab", "Escape"];
const dialogTriggerKeys = ["Enter", " ", "Escape"];

function useKernelSnapshot<T>(instance: { subscribe: (notify: () => void) => () => void }, read: () => T): T {
  const subscribe = React.useCallback((notify: () => void) => instance.subscribe(notify), [instance]);
  return React.useSyncExternalStore(subscribe, read, read);
}

export function HwSliderDemo({ onKey }: { onKey: (line: string) => void }) {
  const instance = useSdkPrimitive(sliderPrimitive, {
    defaultValue: 50,
    min: 0,
    max: 100,
    step: 1,
  });
  useSdkPart(instance, "root");
  useSdkPart(instance, "control");
  useSdkPart(instance, "track");
  const thumbInput = useSdkPart(instance, "thumb-input", { index: 0, id: "0" });

  const value = useKernelSnapshot(instance, () => {
    const value = (instance.get() as { value: number | number[] }).value;
    return Array.isArray(value) ? (value[0] ?? 0) : value;
  });

  // 키보드 전용 구획 — 트랙 누름(rect 주입)·드래그는 uisdk-slider 화면 영역.
  // 방향키는 thumb-input 요소에 keydown(프로브 (12)와 같은 경로).
  const host = sdkKeyHostProps({
    event: () => ({ element: thumbInput.sdkElement }),
    focusElement: () => thumbInput.sdkElement,
  });

  const [lastKey, setLastKey] = React.useState<string | null>(null);

  return (
    <View className="gap-2">
      <Text className="font-sans text-base font-bold text-foreground">
        SLIDER — 방향키 값 조정(키보드 전용)
      </Text>
      <HardwareKeyPressable
        keys={sliderKeys}
        accessibilityLabel="하드웨어 슬라이더 트랙"
        className="h-10 justify-center"
        {...host}
        onKeyDown={(event) => {
          setLastKey(event.key);
          if (hasIosHardwareKeys) host.onKeyDown(event);
          else sendKeyPair(thumbInput, event.key);
          onKey(`slider ↓${event.key}`);
        }}
      >
        <View className="h-1.5 w-full rounded-full bg-muted">
          <View
            className="absolute h-4 w-4 rounded-full bg-primary"
            style={{ left: `${value}%` }}
          />
        </View>
      </HardwareKeyPressable>
      <Text className="font-sans text-xs leading-4 text-muted-foreground">
        value «{String(value)}» · ↓{lastKey ?? "-"} — ArrowLeft/Right가 ±step(step-key)
      </Text>
    </View>
  );
}

/** 다이얼로그 콘텐츠 서브트리 — 네이티브 Modal 창 안에서 열림 동안만 마운트
 *  (언마운트에 잠금 해제 — uisdk-dialog와 같은 수명 계약). 하드웨어
 *  Tab·Escape가 콘텐츠 컨테이너의 host props를 거쳐 커널(layers 창 캡처)로
 *  흘러요. */
export function HwDialogContent({
  instance,
  onKey,
}: {
  instance: SdkPrimitiveInstance;
  onKey: (line: string) => void;
}) {
  const content = useSdkPart(instance, "content");
  const title = useSdkPart(instance, "title");
  const description = useSdkPart(instance, "description");
  const close = useSdkPart(instance, "close");
  const backdrop = useSdkPart(instance, "backdrop");

  React.useLayoutEffect(() => {
    const contentEl = content.sdkElement;
    if (!contentEl) return;
    // 가상 트리 연결 — 안쪽 누름 판정(composedHops)의 고리.
    for (const part of [title, description, close]) {
      const el = part.sdkElement;
      if (el) el.parentElement = contentEl;
    }
  }, [content.sdkElement, title.sdkElement, description.sdkElement, close.sdkElement]);

  const host = sdkKeyHostProps({
    event: () => ({ element: content.sdkElement }),
    focusElement: () => content.sdkElement,
  });

  // 열림 즉시 네이티브 포커스를 콘텐츠로 — Escape·Tab가 도착하는 길.
  // Modal 창 부착 후 한 프레임 미뤄 잡는다(마운트 직후 호출은 흘러넘침).
  // 브리지 View ref 타입은 focus를 선언하지 않아요 — 실행 시점 선택적 호출.
  const contentHostRef = React.useRef<React.ComponentRef<typeof View>>(null);
  React.useLayoutEffect(() => {
    const raf = requestAnimationFrame(() => {
      (contentHostRef.current as unknown as { focus?: () => void } | null)?.focus?.();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const closePress = () => {
    const el = close.sdkElement;
    if (!el) return;
    dispatchSdkWindowEvent("pointerdown", {
      pointerType: "mouse",
      pointerId: 3,
      button: 0,
      buttons: 1,
      clientX: 100,
      clientY: 100,
      target: el,
    });
    dispatchSdkWindowEvent("pointerup", {
      pointerType: "mouse",
      pointerId: 3,
      button: 0,
      buttons: 0,
      clientX: 100,
      clientY: 100,
      target: el,
    });
    fireSdkEvent(el, "click", { detail: 1 });
  };

  return (
    <View className="absolute inset-0 items-center justify-center">
      {backdrop.showing ? (
        <Pressable
          focusable={false}
          accessibilityLabel="다이얼로그 뒷면(바깥누름)"
          className="absolute inset-0 bg-black/50"
          onPress={() => {
            dispatchSdkWindowEvent("pointerdown", {
              pointerType: "touch",
              pointerId: 2,
              button: 0,
              isPrimary: true,
              clientX: 10,
              clientY: 10,
              target: null,
            });
            dispatchSdkWindowEvent("click", {
              pointerType: "touch",
              detail: 1,
              button: 0,
              clientX: 12,
              clientY: 12,
              target: null,
            });
          }}
        >
          <Text className="font-sans text-xs text-white/70" />
        </Pressable>
      ) : null}
      <HardwareKeyView
        ref={contentHostRef}
        keys={dialogKeys}
        autoFocus
        accessibilityLabel="하드웨어 다이얼로그 콘텐츠"
        className="w-72 gap-3 rounded-2xl border border-border bg-background p-4"
        {...host}
        onKeyDown={(event) => {
          if (hasIosHardwareKeys) host.onKeyDown(event);
          else sendKeyPair(content, event.key);
          onKey(`dialog ↓${event.key}`);
        }}
      >
        <Text className="font-sans text-base font-bold text-foreground">모달 제목(title 슬롯)</Text>
        <Text className="font-sans text-xs leading-4 text-muted-foreground">
          열림 동안 Tab·Escape가 레이어에 갇혀요 — 하드웨어 Escape(111)로 닫혀요.
        </Text>
        <Pressable
          focusable={false}
          accessibilityLabel="다이얼로그 닫기"
          className="h-9 items-center justify-center rounded-lg bg-primary active:opacity-85"
          onPress={closePress}
        >
          <Text className="font-sans text-xs font-semibold text-primary-foreground">닫기(close press)</Text>
        </Pressable>
      </HardwareKeyView>
    </View>
  );
}

export function HwDialogDemo({ onKey }: { onKey: (line: string) => void }) {
  const instance = useSdkPrimitive(dialogPrimitive, {});
  const trigger = useSdkPart(instance, "trigger");

  const open = useKernelSnapshot(instance, () => Boolean((instance.get() as { open?: boolean }).open));
  const lastLogged = React.useRef<boolean | null>(null);
  React.useEffect(() => {
    if (open !== lastLogged.current) {
      lastLogged.current = open;
      onKey(`dialog ${open ? "열림" : "닫힘"}(kernel)`);
    }
  }, [open, onKey]);

  // 트리거도 키 호스트 — 열림 동안 실 포커스가 트리거에 남아 있어도
  // Escape가 요소 발송으로 흘러 창에 닿아요(layers 캡처 — 발송 요소 불문).
  const host = sdkKeyHostProps({
    event: () => ({ element: trigger.sdkElement }),
    focusElement: () => trigger.sdkElement,
  });

  const openPress = () => {
    const el = trigger.sdkElement;
    if (!el) return;
    dispatchSdkDocumentEvent("pointerdown", {
      pointerType: "touch",
      pointerId: 1,
      button: 0,
      isPrimary: true,
      clientX: 20,
      clientY: 20,
    });
    fireSdkEvent(el, "click", { detail: 1 });
  };

  // 안드로이드 뒤로가기 — 같은 커널 경로로 Escape를 발송해 닫는다(발송 요소
  // 불문 — layers 창 캡처). 트리거 요소는 항상 마운트돼 있어 송신점이 안전해요.
  const backPress = () => {
    sendKeyPair(trigger, "Escape");
  };

  return (
    <>
      <View className="gap-2">
        <Text className="font-sans text-base font-bold text-foreground">DIALOG — Escape 닫기(하드웨어)</Text>
        <HardwareKeyPressable
          keys={dialogTriggerKeys}
          accessibilityLabel="하드웨어 다이얼로그 열기"
          className="h-11 items-center justify-center rounded-xl bg-primary active:opacity-85"
          {...host}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              if (hasIosHardwareKeys) openPress();
            } else if (hasIosHardwareKeys) {
              host.onKeyDown(event);
            } else {
              sendKeyPair(trigger, event.key);
            }
            onKey(`dialog ↓${event.key}`);
          }}
          onPress={openPress}
        >
          <Text className="font-sans text-sm font-semibold text-primary-foreground">
            {open ? "열림(트리거)" : "다이얼로그 열기(Enter·터치)"}
          </Text>
        </HardwareKeyPressable>
        <Text className="mt-2 font-sans text-xs leading-4 text-muted-foreground">
          open {String(open)} · 잠금 overflow «{SdkDocument.documentElement.style.getPropertyValue("overflow")}»
        </Text>
      </View>
      {/* 네이티브 Modal 창 — 오버레이가 화면 전체를 덮고 하드웨어 키가
          이 창 안의 포커스로 흘러요. 열림 동안만 콘텐츠 마운트(수명 계약). */}
      <Modal
        visible={open}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={backPress}
      >
        {open ? <HwDialogContent instance={instance} onKey={onKey} /> : null}
      </Modal>
    </>
  );
}
