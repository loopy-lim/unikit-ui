# 사이클 102 요구 — 네이티브 에디터의 참조 구현 대비 잔여 점검과 진행

- 원 요청 1(해석 없음): «Tiptap의 rn버전 되려나? 안되는게 있다면 무엇이 있을까?»
- 원 요청 2(해석 없음): «그러면 가능하면 다른 것들도 모두 확인해주고 진행해줄래??»
- 범위 확정: 요청 1 답변이 «공식 가이드·10tap과 다른 점»으로 적은 ① 명령 `id` 상관·타임아웃 ② iOS 브리지 준비 폴링 ③ ledger 잔여(화이트 플래시·iOS BLOCKED·WebView 서피스 캡처 — [99-implementation-evidence.md](99-implementation-evidence.md) §6), 그리고 공식 가이드 «Known limitations» 3건(캐럿 가림·콘텐츠 높이 미보고·표 셀 안 리턴)을 전부 점검한다. 고치는 것은 **실측·원문으로 확정된 것**으로 한정하고, 판단이 필요한 것은 측정값과 선택지로 남긴다.
- 기준 리비전: fc3725c(main) 위에서 작업. 작업 트리에 이미 있던 미커밋 변경(`packages/unikit/package.json`의 `unikit-gpui` 조건·`src/bridge/gpui.tsx`)은 건드리지 않는다.
- 조사: 2026-11-30 — 안드로이드 에뮬레이터(AVD `unikit`·android-35·System WebView 124.0.6367.219·`-gpu swiftshader_indirect`), 헤드리스 Chromium(Playwright 1.65.1 + 번들 `dist/index.html`), 원문 대조(tiptap «Tiptap for mobile apps» 가이드, `ueberdosis/tiptap-mobile-bridge`의 `react_native_example/src/{TiptapBridge,EditorWebView}.tsx`·`GUIDE.md`, `10play/10tap-editor` main의 `RichText.tsx`·`rendererRecovery.ts`·`utils.ts`·`useAndroidFocusKeyboard.ts`, `react-native-webview` 14.0.1의 JS·Android·iOS 소스).

## 기준선 실측 (수정 전, 에뮬레이터)

| 번호 | 점검 항목 | 결과 | 근거 |
|---|---|---|---|
| B1 | 실행 중 테마 전환 | **결함** — WebView가 통째로 재로드됨. 실행 취소 활성 → 비활성, 플레이스홀더 2프레임 깜빡, 캐럿·키보드 소실 | 도그푸딩 화면 임시 롱프레스 토글 계측 → a11y «되돌리기» enabled true→false, 30fps 녹화 f55(«caret-here»)→f56–57(«여기에 마크다운으로 적어 봐»)→f58(«caret-here»). 원인은 9aaeed5의 `useMemo(..., [colorScheme])` — iOS `setSource`/Android `onAfterUpdateTransaction` 모두 `source` 변경 시 재로드(RNW 소스 확인) |
| B2 | 렌더러 종료 복구 | 동작(안드로이드) — `kill -9 sandboxed_process` 뒤 기존 `reload()`로 문서 복원·툴바 재활성(실행 취소 이력은 소실) | logcat «The WebView rendering process was killed by the system», 4초 뒤 스크린샷·a11y. 다만 안드로이드 공식 문서는 죽은 렌더러의 WebView 재사용을 금지하고 10tap은 «an iOS reload does not bring an html page back»를 기록 — iOS는 미실측 |
| B3 | 키보드와 캐럿 | **결함** — 키보드가 WebView를 덮음(WebView `[0,228][1600,2496]` 그대로). 문서 끝에서 입력한 줄이 키보드 상단에 걸쳐 잘림 | a11y WebView bounds, 6연속 스크린샷 크롭(«Line19» 윗반만 보임, 키보드 상단 y≈1810). 도그푸딩 앱이 엣지투엣지라 `adjustResize`가 창을 줄이지 않고 `KeyboardAvoidingView`는 안드로이드에서 `behavior` 미지정 |
| B4 | 포커스 전 툴바 탭 | 서식은 적용되고 DOM 포커스도 잡히지만 소프트 키보드가 열리지 않음 | 빈 문서에서 «제목 1» 탭 → a11y `EditText focus=true`·`dumpsys input_method` `mInputShown=false` |
| B5 | 다크 첫 페인트 | 정상 — 흰 프레임 0 | 다크 설정 뒤 «새 문서» 진입 30fps 녹화 291프레임, 편집 영역 평균 휘도 0.029~0.032 |
| B6 | WebView 서피스 캡처 | **해소** — `adb exec-out screencap -p`·`adb shell screenrecord`는 WebView를 담는다 | 플레이스홀더·본문·캐럿이 캡처에 보임(사이클 95의 «서피스 미캡처»는 `agent-device screenshot` 경로에 국한) |

## 과제

1. **테마 전환 재로드 제거** — 번들 HTML의 테마를 마운트·재로드 시점에만 정하고 `source`를 고정한다. 실행 중 전환은 기존 `theme` 메시지로 처리한다.
2. **장애 복구 감시** — 렌더러 종료·로드 오류·`ready` 미도착을 한 사고로 묶어 WebView 인스턴스를 새로 마운트한다. 첫 실패 즉시, 이후 지수 백오프, 상한 뒤 포기, 앱 전면 복귀 시 재시도.
3. **키보드 가림 보정** — 라이브러리가 키보드 상단과 에디터 래퍼 바닥의 겹침을 실측해 그 높이만큼 바닥 여백을 넣는다(소비자가 이미 회피하면 0).
4. **캐럿 여백·재노출** — 번들에서 트랜잭션 스크롤의 하단 여백을 24px로 두고, 뷰포트가 줄어들면 DOM 선택을 기준으로 캐럿을 다시 보이게 한다.
5. **점검만 하고 바꾸지 않은 것** — 아래 표. 측정값과 사유를 [102-design-plan.md](102-design-plan.md) §3에 남긴다.

## 승인 기준 (AC)

- **AC-1** — 실행 중 테마 전환 뒤 실행 취소 이력이 보존된다(«되돌리기» 활성 유지)·재로드 프레임(플레이스홀더) 0.
- **AC-2** — 렌더러 종료 뒤 5초 안에 새 WebView 인스턴스로 문서가 복원되고 툴바가 다시 활성화된다. 실행 취소 이력은 비워진다(불가피).
- **AC-3** — `ready`가 오지 않는 페이지는 즉시 1회 + 1·2·4·8초 뒤 4회 교체하고 멈춘다. 앱이 전면으로 돌아오면 다시 시도한다. 순수 모듈 단위 테스트와 에뮬레이터 와이어링 실측 둘 다 통과.
- **AC-4** — 키보드가 WebView를 덮는 레이아웃에서 문서 끝·중간 어디서든 입력 줄의 캐럿 하단이 보이는 영역 바닥에서 24px(±3) 위에 머문다. 에뮬레이터와 헤드리스 Chromium 둘 다.
- **AC-5** — 다크 모드 첫 페인트의 흰 프레임 0(회귀 방지).
- **AC-6** — 공개 계약 불변: `MarkdownEditorProps`·`MarkdownEditorState`·`MarkdownEditorHandle`·브리지 메시지 타입 변경 없음, `change` 메시지 빈도 증가 없음.
- **AC-7** — 게이트: 루트 `typecheck`(이 작업 파일 0에러)·`audit:design` 12/12·`bun test`·`build:editor`·`test:visual` 전부 exit 0.
