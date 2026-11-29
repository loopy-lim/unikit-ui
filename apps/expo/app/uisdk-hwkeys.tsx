// 하드웨어 키보드 → 커널 직결 참조 화면(«다 go» 하드웨어 키 마일스톤).
// M2-④(uisdk-roving)는 화면 키패드의 합성 발송만 다뤘어요 — 이 화면은
// sdkKeyHostProps(컨테이너 전략)로 «실제 하드웨어 키»가 브리지 View
// onKeyDown(RN 0.88 W3C 규격 — MainApplication의 enableKeyEvents 레시피,
// 이슈 #19 §1.2)에서 커널 keydown으로 흐르는 끝을 실증해요.
//
// 컨테이너 전략: 목록 파트 하나만 focusable이고 항목 뷰는 포커스 불가 —
// 네이티브 화살표 탐색이 항목 사이를 움직일 대상이 없으므로 방향키 소유권이
// 커널 roving에 단독으로 남아요(#19 스파이크 §2.2 실측의 이중 루빙 우회).
// 발송 target은 «실제 포커스 항목 우선»(웹 keydown과 같은 계약 — 커널이
// tab.el === event.target으로 현재 항목을 찾아요).
//
// tabs 데모는 manual 활성화 — 방향키는 포커스(activeElement)만 옮기고(tabs
// roving은 remember:false라 stop이 선택을 따라요) Enter가 값을 바꿔요.
// radio 데모는 기본값(값·포커스 동시 이동).
//
// slider 데모(키보드 전용): thumb-input 요소에 keydown — ArrowLeft/Right가
// ±step(step-key), Home/End가 양끝(이슈 #43 «v1 경계» 항목의 하드웨어 실증).
// dialog 데모: Escape(111)가 트리거·콘텐츠 어디에 있든 요소 keydown →
// 창 캡처 → 레이어 onEscape → 닫힘(escape-key) — Tab 트랩도 같은 경로.
//
// 그룹 경계 계약(실측 예정): 컨테이너 사이의 방향키는 네이티브 탐색이 실
// 포커스를 옮겨요(커널 preventDefault가 비동기 JS라 네이티브 결정에 못
// 미쳐요) — 커널의 값 이동은 완료되지만, 다음 키는 포커스을 받은 이웃
// 컨테이너로 가요. 안드로이드의 «방향키로 컨트롤 사이 이동» 관행과 같아요.
//
// 기기 실증(2026-11-23, 에뮬레이터 390×844dp, 클린 재시작, 플래그 on 빌드):
//   DPAD_DOWN 첫 주입 → 탭 목록 컨테이너 포커스 + 가상 포커스 a 동기 ✓,
//   DPAD_RIGHT → 포커스 b(값 a 유지 — manual) ✓, ENTER → 값 «b» 이유
//   item-press(커널 직접 선택) ✓, 그룹 경계 DOWN → tabs는 ArrowDown 무시
//   (수평 목록)하고 네이티브가 radio 컨테이너로 실 포커스 이동 + radio
//   onFocus 동기 ✓, radio DPAD_DOWN/UP → 값·포커스 동시 이동
//   (list-navigation)·비활성 c 건너뜀(램) ✓, 경계 UP → radio 처리 후
//   네이티브가 tabs로 이동(다음 키는 tabs가 수신) ✓.
//   경계 실측: MOVE_HOME/MOVE_END(122/123)는 RN 코어가 key "Unidentified"로
//   번역 — 커널 도달 불가(브리지 수준 결핍, 화면 키패드 발송은 무관).
import * as React from "react";
import {
  setSdkElementFocusMode,
  setSdkElementPopupMode,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";
import { HwDialogDemo } from "../parts/uisdk-hwkeys-dialog";
import { HwRadioDemo, HwTabsDemo } from "../parts/uisdk-hwkeys-tabs";
import { HwSliderDemo } from "../parts/uisdk-hwkeys-dialog";
export default function UisdkHwkeys() {
  const insets = useSafeAreaInsets();
  const [log, setLog] = React.useState<string[]>([]);
  const pushLog = React.useCallback((line: string) => {
    setLog((prev) => [line, ...prev].slice(0, 6));
  }, []);

  React.useEffect(() => {
    setSdkElementFocusMode(true);
    setSdkElementPopupMode(true);
    return () => {
      setSdkElementFocusMode(false);
      setSdkElementPopupMode(false);
    };
  }, []);

  // 콘텐츠(탭·라디오·슬라이더·다이얼로그 4섹션 + 이벤트 로그)가 폰 화면 높이를
  // 넘어요 — uisdk 화면 관례대로 브리지 ScrollView로 감싸고(uisdk-agent와 동일)
  // 안전 영역은 양끝 스페이서 View로. 스크롤 없이는 하단 DIALOG 섹션이 도달
  // 불가능해요(E2E 45855459563에서 하단 라벨 미가시로 확인).
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-6"
    >
      <View style={{ height: insets.top + 20 }} />
      <Text className="font-sans text-xl font-bold tracking-tight text-foreground">
        하드웨어 키 → 커널 직결
      </Text>
        <Text className="mt-1 font-sans text-xs leading-4 text-muted-foreground">
          실제 하드웨어 키(RN 0.88 View onKeyDown — enableKeyEvents 플래그)가 sdkKeyHostProps를
          거쳐 커널 keydown으로 흘러요. 목록 파트만 focusable(컨테이너 전략) — 방향키 소유권이
          커널 roving에 있어요. 터치도 함께 동작해요.
        </Text>
        <View className="mt-5 gap-6">
          <HwTabsDemo onKey={pushLog} />
          <HwRadioDemo onKey={pushLog} />
          <HwSliderDemo onKey={pushLog} />
          <HwDialogDemo onKey={pushLog} />
        </View>
        <Text className="mt-6 font-sans text-xs leading-4 text-muted-foreground">최근 이벤트</Text>
        {log.map((line, i) => (
          <Text key={`${line}-${i}`} className="font-sans text-xs leading-4 text-muted-foreground">
            {line}
          </Text>
        ))}
      <View style={{ height: insets.bottom + 24 }} />
    </ScrollView>
  );
}

