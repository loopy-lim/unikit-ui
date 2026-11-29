// P3 확장 화면 — position()을 «1회 계산»이 아니라 본래 설계인 «계속 따라가는
// 배치 엔진»으로 RN에서 구동해요. docs/sdd/100 §7 증거(uisdk-position의 다음 단계).
//
// P2와 달라진 것(전부 ui-sdk의 공식 @stable 계약):
// - VirtualAnchor: 노드가 아닌 {x,y}·{getBoundingClientRect} 앵커. position()이
//   rAF 루프를 닫지 않고(unwatched 경로) 매 프레임 앵커를 다시 읽어요.
// - options도 getter로 전달 → 열린 채로 side/align을 바꾸면 다음 프레임에 재배치.
// - arrow 옵션 → 화살표 요소에 offset·data-side 기록(tooltip·popover 핵심).
// - ScrollView onScroll → measureInWindow로 rect 캐시를 제자리 갱신(updateRect)
//   → 스크롤하는 동안 팝업이 앵커를 따라감. 충돌 플립도 매 프레임 재판정.
//
// 이슈 #12 수정(2026-11-18 재실증 후):
// - 팝업의 세계를 visualViewport로 헤더(제목·side/align/닫기 컨트롤) 아래
//   대역으로 알려줘요(bindVisualViewport). 웹에서 키보드가 열려 visualViewport가
//   줄어들면 팝업이 플립되는 것과 같은 계약 — 플립·클램프·available 전부
//   코어가 이 대역 기준으로 판정해 side=top·align=end가 컨트롤을 덮지 않아요.
// - 레이어 분리: 헤더 zIndex 20 > 팝업 zIndex 10. 전환 직후 1프레임 배치
//   지연에 팝업이 대역을 넘어도 컨트롤 hit 영역이 살아 있어요(RN 형제
//   zIndex는 그리기·터치 순서 모두에 적용).
//
// 흐름: 앵커 눌림 → 팝업 투명 렌더(크기 측정) → measureInWindow → position()에
// 앵커 getter·옵션 getter 전달 → rAF 루프 상시 가동 → style/attr 쓰기가
// observer 훅으로 화면 상태에 반영. stop()은 닫을 때만(루프·인터벌 정리).
//
// 보는 포인트:
// - side 버튼 순환: 요청 side대로 붙고, 대역(헤더 아래~화면 끝)이 부족하면
//   ui-sdk가 스스로 플립. 스크롤 앵커는 헤더 바로 아래(위 공간 12dp)라
//   side=top이 즉시 bottom으로 플립돼요(data-side로 확인). 정적 앵커는
//   위 공간이 187dp라 플립 없이 대역 안에 올라가요.
// - align 버튼 순환: start/center/end 정렬이 열린 채로 이동.
// - 화살표: 매 배치마다 앵커 쪽 가장자리에 정렬(computeArrow · --arrow-offset).
// - 스크롤 앵커로 열고 리스트를 스크롤: 팝업이 실시간 추종(쓰기 횟수 증가).
// - 메인 축 공간 부족: SDK는 클램프 대신 --available-width/height를 알려와요.
//   팝업이 그 값을 max 크기로 취하면(웹의 max-width 계약) 화면 안에 온전히 들어와요.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import { Dimensions, View as RNView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";

import {
  bindVisualViewport,
  FakeElement,
  installDomStubs,
  pxToNumber,
  rectFrom,
  updateRect,
  type FakeRect,
  type FakeStyle,
} from "@unikit-bridge/ui/behaviors/ui-sdk-dom";
import { position } from "@ui-sdk/core";

installDomStubs();

export const POPUP_WIDTH = 224;
export const POPUP_HEIGHT = 132;
export const SIDE_OFFSET = 8;
export const ARROW_SIZE = 12;

export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
export type AnchorMode = "static" | "scroll";

export const SIDES: Side[] = ["bottom", "top", "right", "left"];
export const ALIGNS: Align[] = ["start", "center", "end"];

export type Placed = {
  left: number;
  top: number;
  side: string;
  align: string;
  arrowSide: string;
  arrowAlong: number | null;
  availableWidth: number | null;
  availableHeight: number | null;
  writeCount: number;
  anchorRect: FakeRect;
};

export type HostView = ComponentRef<typeof RNView>;
export type StopHandle = ReturnType<typeof position>;

export const measure = (ref: RefObject<HostView | null>): Promise<FakeRect> =>
  new Promise((resolve) => {
    const el = ref.current;
    if (!el) {
      resolve(rectFrom(0, 0, 0, 0));
      return;
    }
    el.measureInWindow((x, y, width, height) => {
      resolve(rectFrom(x ?? 0, y ?? 0, width ?? 0, height ?? 0));
    });
  });

// 스파이크 화면 전용 계측(sdd/100 «디버그 텔레메트리 경계») — 제품 FakeStyle에서
// 쓰기 카운터가 제거됐으므로(PR #27 사후 리뷰 F-1), 화면이 style의 setProperty를
// 감싸 총 쓰기 횟수를 로컬로 세요(추종 중 갱신 빈도 증거).
export function countStyleWrites(style: FakeStyle) {
  const log = { writeCount: 0 };
  const setProperty = style.setProperty.bind(style);
  style.setProperty = (key: string, value: string) => {
    log.writeCount += 1;
    setProperty(key, value);
  };
  return log;
}

export {
  bindVisualViewport,
  rectFrom,
  updateRect,
  pxToNumber,
  FakeElement,
  type FakeRect,
} from "@unikit-bridge/ui/behaviors/ui-sdk-dom";
export { position } from "@ui-sdk/core";
export { View } from "@unikit-bridge/ui/primitives";
