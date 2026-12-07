# `@unikit-bridge/a2ui`

같은 A2UI 설정 메시지와 액션을 React Web과 NSH에서 실행하는 UniKit 내부 패키지예요. Bun 워크스페이스의 비공개 패키지라 npm에 배포하지 않아요. 두 앱은 같은 이름으로 가져와요.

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
| NSH 렌더링 | [`experiments/nsh-settings/a2ui/A2uiDemo.tsx`](../../experiments/nsh-settings/a2ui/A2uiDemo.tsx) |

두 렌더러는 이 패키지를 읽지만 서로 import하지 않아요. 공용 코드는 패키지 안의 순수 TypeScript만 참조해요. 플랫폼에만 필요한 컴포넌트나 파일 접근 권한은 각 앱에 두고, 화면 정의는 복사하지 않아요. 같은 동작을 다른 렌더러에서도 쓸 때만 공용 계약에 추가해요.

`bun run test`는 공용 액션과 의존 방향을 검사해요. [웹·GTK 실행과 지원 범위](../../experiments/nsh-settings/a2ui/README.md)는 예제 문서에 있어요. OTA 준비 도구는 이 패키지를 임시 빌드의 `node_modules`에 복사해, NSH 번들러가 개발 환경과 같은 이름으로 읽게 해요. 배포된 TSX 번들은 실행 중에 npm에서 패키지를 내려받지 않아요.
