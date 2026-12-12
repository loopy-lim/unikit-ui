# UI SDK 네이티브 조작: 결과와 남은 작업

Android API 35 x86_64 에뮬레이터와 내부 macOS VM의 iPhone 17(iOS 26.0) 시뮬레이터에서 확인한 결과예요. iPhone은 [테스트 빌드용 Swift 호환 수정](README.md#실행)을 적용했어요. 이 결과는 실제 하드웨어나 패치 없는 iOS 제품 빌드의 통과를 뜻하지 않아요.

| 검사 | Android | iPhone 17 |
|---|---:|---:|
| 기본 슬롯 연결 | 53/53종 · 364/364슬롯 | 53/53종 · 364/364슬롯 |
| 준비된 화면 조작 | 38/39종 | 36/39종 |
| 합성 SDK 이벤트 | 13/13종 | 13/13종 |
| 네이티브 조작 또는 표시 검사 미작성 | 14종 | 14종 |

두 플랫폼에서 화면 조작을 통과한 항목은 36종이에요. 여기에는 실제 Expo 데모와 SDK 슬롯에 연결한 테스트 전용 네이티브 버튼·입력이 포함돼요. 합성 이벤트는 화면 조작 수치에 합산하지 않아요.

## 후속 검증

[GitHub 이슈 #51](https://github.com/loopy-lim/unikit-ui/issues/51)의 후속 결과는 [기기별 근거](../../docs/sdd/issue-51-native-interaction-followup.md)와 [재현 절차](coverage/README.md)에 기록해요.

- Tabs와 Slider는 Android·iPhone에서 수정 후 통과했어요. Slider의 시스템 제스처 취소는 iPhone에서, Android는 SDK 합성 취소만 확인했어요. Number Input의 증가·감소와 확정은 두 시뮬레이터에서 통과했고 [실험 PR #54](https://github.com/loopy-lim/unikit-ui/pull/54)는 아직 미병합이에요.
- Android의 후속 흐름 10개를 통과했어요. iPhone에서 시스템 파일 선택과 PNG 저장, 하드웨어 키를 이용한 Timeline·Toolbar 초점 이동과 Trigger Menu 중간 입력을 확인했어요. Android와 iPhone에서 내보낸 PNG는 원본의 80×60 영역과 일치했어요.
- 최초 검사에서는 IME 조합 중 추천을 억제하는 SDK 계약만 통과했어요. [#58 후속 검사](coverage/README.md#trigger-menu-한글-조합-58)에서 Expo 어댑터를 연결하고 Android Gboard와 iOS 26 한국어 두벌식의 조합·확정·취소를 확인했어요. 최초 집계는 그대로 유지해요.

## 최초 검증에서 남긴 항목

| 항목 | Android | iPhone 17 | 후속 검증 |
|---|---|---|---|
| Tabs | 실패 | 실패 | 오른쪽 키 패드 조작 후 콜백·초점은 `c`로 바뀌었지만, 화면 값은 `a`에 남아요. 선택 값과 패널 표시가 같이 바뀌는지 확인해요. |
| Number Input | 통과 | 실패 | 증가 버튼을 누르면 `TypeError: undefined is not a function`과 함께 테스트 앱이 두 번 종료됐어요. 증가·감소의 값·커밋을 양쪽에서 다시 확인해요. |
| Slider | 통과 | 실패 | iPhone에서 트랙 탭과 스텝은 확인했지만 드래그를 놓은 뒤 `drag` 커밋이 표시되지 않았어요. 이동·놓기·취소를 확인해요. |
| Avatar | 미실행 | 미실행 | 이미지 로드·실패 시 이미지와 대체 텍스트 전환을 확인해요. |
| Date Input, Time Input | 미실행 | 미실행 | 실제 키보드로 구간 입력, 수정, 지우기와 값 반영을 확인해요. |
| File Input | 미실행 | 미실행 | 시스템 파일 선택, 취소, 제거를 확인해요. |
| Hover Card | 미실행 | 미실행 | 터치와 포인터 입력에서 지원하는 열기·닫기 경로를 각각 확인해요. |
| Image Cropper | 미실행 | 미실행 | 이미지 선택, 자르기 영역 이동·확대, 내보내기를 확인해요. |
| Menubar | 미실행 | 미실행 | 메뉴 두 개를 연결해 열기, 이동, 선택 후 닫기를 확인해요. |
| Resizable | 미실행 | 미실행 | 핸들 드래그, 최소·최대 크기, 손을 뗀 뒤 크기 확정을 확인해요. |
| Timeline, Toolbar | 합성 이벤트만 통과 | 합성 이벤트만 통과 | 실제 초점 이동과 입력을 확인해요. |
| Trigger Menu | 미실행 | 미실행 | 실제 입력기의 트리거 문자, 커서 위치, 조합 입력, 항목 선택을 확인해요. |
| Meter, Progress, Separator | 표시 검사 미작성 | 표시 검사 미작성 | 직접 조작하는 컨트롤이 아니에요. 값이나 방향을 바꿨을 때 표시와 접근성 속성을 확인해요. |

- [ ] 실패한 3종의 재현과 수정 후 양쪽 기기 테스트를 통과해요.
- [ ] 미검증 14종에 별도 화면 또는 표시 테스트를 추가하고 양쪽 기기에서 실행해요.
- [ ] 결과와 실패 시점의 캡처·JUnit은 `e2e-evidence/ui-sdk-interactions/`에 저장해요. 원본 로그와 스크린샷은 Git에 커밋하지 않아요.
