# React Web·NSH 공통 A2UI 설정

[내부 패키지 `@unikit-bridge/a2ui`](../../../packages/a2ui/README.md)의 `profile.ts`가 화면, 모델 경로, `profile.apply` 액션, 응답을 한 번 정의해요. [React Web의 `/parity/a2ui`](../../../apps/web/app/parity/a2ui/page.tsx)는 기존 UniKit 컴포넌트로, NSH 앱의 **A2UI** 탭은 [네이티브 렌더러](A2uiDemo.tsx)로 그려요. 공용 폴더의 `protocol.ts`는 React나 NSH에 의존하지 않고 메시지 검사, 모델 바인딩, 액션 직렬화와 응답 처리를 맡아요. 두 렌더러는 각자의 패키지나 앱에서 같은 UniKit 테마 토큰을 사용해요.

이름을 입력하고 **Include alerts**를 바꾼 뒤 **Apply profile**을 누르면, 두 앱 모두 `profile.apply`에 문자열 이름과 불리언 알림 값을 넣어 보내요. 로컬 응답기가 앞뒤 공백을 정리하고 결과 문구를 돌려줘요. 빈 이름은 거절하고, 적용 전에는 이전 결과를 유지해요. 각 실행의 메모리에 상태를 두므로 Web과 NSH가 세션을 서로 동기화하는 것은 아니에요.

기존 인사 카드는 `A2uiDemo`와 독립 테스트용 `App.tsx`에 남아 있어요. NSH 렌더러는 브라우저나 WebView 대신 NSH 컨트롤을 사용해요.

**프로토콜 기준:** 공식 저장소의 [버전 목록](https://github.com/google/A2UI/blob/aaf3b14ece0688a1818bd968cf2991ed85899d8e/specification/versions.json)이 current로 표시한 A2UI **1.0**이에요. [메시지 스키마·공식 예제](https://github.com/google/A2UI/tree/aaf3b14ece0688a1818bd968cf2991ed85899d8e/specification/v1_0)와 같은 리비전의 [basic 카탈로그](https://github.com/google/A2UI/blob/aaf3b14ece0688a1818bd968cf2991ed85899d8e/catalogs/basic/v1/catalog.json)를 기준으로 삼아요. 카탈로그 ID는 식별자일 뿐 다운로드하지 않아요.

| 방향 | 지원 범위 |
| --- | --- |
| 에이전트 → 화면 | JSON 문자열 하나당 `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface` 중 하나. 동시에 surface 하나만 열어요. 생성 시 catalogId를 명시하고, 구성과 모델은 후속 메시지로 보내요. |
| 컴포넌트 | `Column` 루트, ID 배열 자식, `Text`, 단일 행 `TextField`, 불리언 바인딩을 받는 `CheckBox`, Text 자식 하나인 `Button`. ID별로 교체하며 매 업데이트 직후 트리가 완결돼야 해요. |
| 모델 | `/name` 같은 한 단계 경로의 문자열·불리언 값과 `null` 삭제. 입력과 체크박스는 경로에 연결돼요. 서로 다른 타입의 필드가 같은 경로를 쓰거나 응답이 바인딩 타입과 맞지 않으면 거절해요. |
| 화면 → 에이전트 | 버튼의 `event`를 `action`으로 직렬화해요. surface·발생 컴포넌트 ID, 이벤트 이름, ISO 시각, 현재 입력값으로 해석한 컨텍스트를 담아요. |

[공용 `profile.ts`](../../../packages/a2ui/profile.ts)와 [`loopback.ts`](loopback.ts)는 네트워크 대신 각각 `profile.apply`와 `greet` 액션을 읽고 `updateDataModel` 응답을 돌려줘요. 인증, 외부 LLM, 원격 실행, URL 열기, 함수 호출, 전송 계층, 다른 카탈로그·버전, 전체 적합성 인증은 범위 밖이에요. `receive()`는 미지원 필드·버전·컴포넌트·경로, 잘못된 참조, 순환, 크기·깊이 제한 위반에 예외를 던지고 기존 상태는 바꾸지 않아요. 외부 전송 계층을 추가한다면 이 경계에서 거절을 처리해야 해요.

저장소 루트에서 발행·배포 없이 확인해요.

```sh
bun install --frozen-lockfile
bun run test                                    # 공용 계약과 의존 방향 포함
bun run test:visual                             # React Web의 a2ui.spec.ts 포함
cd experiments/nsh-settings
nsh test                                        # 앱의 A2UI 탭과 NSH 카탈로그
nsh test --target linux App.test.tsx             # 실제 GTK 창의 A2UI 탭
```

직접 열려면 React Web 앱을 실행하고 `/parity/a2ui`로 이동하거나, NSH 0.8.1에서 `nsh run --target linux`로 시작한 뒤 **A2UI** 탭을 열어요. GTK 실행에는 개발 호스트와 디스플레이가 필요해요. Win32 호스트, 다른 렌더러, 원격 전송은 이 시나리오에서 검증하지 않았어요.

## 비슷한 구조

[서버 주도 UI(SDUI)](https://a2ui.org/)는 앱 코드에 화면을 고정하는 대신 서버나 에이전트가 데이터를 보내고 클라이언트가 그리는 방식이에요. 이 예제에서는 같은 계약을 로컬에서 재현해요. [Adaptive Cards](https://adaptivecards.io/)는 여러 호스트가 같은 JSON 카드를 그리게 하고, [JSON Forms](https://jsonforms.io/)는 스키마로 폼과 검증을 정의하고 렌더러를 바꿀 수 있게 해요. React를 대체하는 UI 엔진 하나를 만드는 것보다, 각 렌더러가 공통 계약을 지키게 하는 쪽에 가까워요.
