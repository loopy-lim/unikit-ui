# `@unikit-bridge/a2ui`

같은 A2UI 설정 메시지와 액션을 React Web과 Expo React Native에서 실행하는 UniKit 내부 패키지예요. Bun 워크스페이스의 비공개 패키지라 npm에 배포하지 않아요. 두 앱은 같은 이름으로 가져와요.

```ts
import { profileSettings, startScenario } from "@unikit-bridge/a2ui";

const surface = startScenario(profileSettings);
```

| 바꾸려는 것 | 위치 |
| --- | --- |
| 두 렌더러가 사용하는 패키지 진입점 | [`index.ts`](index.ts) |
| 공통 설정 화면, 모델 경로, `profile.apply` 응답 | [`profile.ts`](profile.ts) |
| A2UI 메시지 검사, 모델 바인딩, 액션 직렬화 | [`protocol.ts`](protocol.ts) |
| React Web 렌더링 | [`apps/web/app/parity/a2ui/page.tsx`](../../apps/web/app/parity/a2ui/page.tsx) |
| React Native 렌더링 | [`apps/expo/app/a2ui.tsx`](../../apps/expo/app/a2ui.tsx) |

두 렌더러는 이 패키지를 읽지만 서로 import하지 않아요. 공용 코드는 패키지 안의 순수 TypeScript만 참조해요. 플랫폼에만 필요한 컴포넌트나 파일 접근 권한은 각 앱에 두고, 화면 정의는 복사하지 않아요. 같은 동작을 다른 렌더러에서도 쓸 때만 공용 계약에 추가해요.

## 실행과 확인

저장소 루트에서 `bun install` 후 `bun run expo start`로 쇼케이스를 열고 **A2UI — 프로필 설정**을 선택해요(`/a2ui`). 웹에서는 `bun run web dev`로 시작하고 `/parity/a2ui`를 열어요.

**Display name**에 이름을 입력하고 **Include alerts**를 바꿔도 이전 결과는 그대로예요. **Apply profile**을 누르면 로컬 응답기가 이름 앞뒤의 공백을 정리하고 알림 상태와 함께 보여 줘요. 빈 이름은 거절해요. 각 화면은 메모리에만 상태를 두고 세션을 동기화하거나 외부로 전송하지 않아요.

`bun run test`는 공용 액션과 의존 방향을, `bun run test:visual`은 웹의 입력과 적용 동작을 검사해요. Expo 쇼케이스가 설치된 Android 환경에서는 저장소 루트에서 `maestro test .maestro/a2ui.yaml`로 카탈로그 진입, 빈 이름 거절, 알림 켜기·끄기, 목록 복귀를 확인해요.
