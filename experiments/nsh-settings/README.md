# UniKit Settings · NSH 예제

[Longbridge Native Shell](https://nsh.dev/)로 실행하는 독립 TSX 앱이에요. NSH가 화면을 그리며 React, React Native, Tauri, WebView를 사용하지 않아요. 앱 디렉터리는 Bun 워크스페이스 밖에 있지만, A2UI 탭은 UniKit의 워크스페이스 내부 패키지 [`@unikit-bridge/a2ui`](../../packages/a2ui/README.md)를 가져와요. 스타일은 [UniKit 테마 토큰](../../packages/unikit/src/theme/tokens.ts)을 NSH의 라이트·다크 토큰으로 변환해 사용해요.

## 실행

[NSH v0.8.1 릴리스](https://github.com/longbridge/nsh/releases/tag/v0.8.1)에서 OS에 맞는 CLI와 호스트를 받아 `nsh`를 `PATH`에 추가해요. Linux 호스트에는 GTK 4와 WebKitGTK 6 런타임 라이브러리가 필요해요. 이 예제 자체가 WebView를 사용하는 것은 아니에요.

저장소 루트에서 실행해요.

```sh
bun install --frozen-lockfile
cd experiments/nsh-settings
nsh --version
nsh run --target linux --window-size 600x680
```

- **Settings**에서 이름을 입력하고 `Notifications`를 켠 다음 `Apply profile`을 누르거나 Enter를 누르면 `Applied profile`에 상태가 표시돼요. 공백만 있는 이름은 적용되지 않아요. `Appearance` 스위치는 테마를 즉시 바꿔요. 설정은 현재 세션에만 남고 알림을 실제로 보내지는 않아요.
- **Catalog**에서 [62종 컴포넌트 대응표](catalog/README.md)의 12개 샘플을 열 수 있어요. 53종은 핵심 동작을, 9종은 일부를 구현했어요. 기존 UniKit API와 일대일 호환되는 패키지는 아니에요.
- **A2UI**에서 [React Web과 공통인 A2UI 1.0 설정 화면](a2ui/README.md)의 입력과 액션을 시험할 수 있어요. 로컬 응답기가 같은 JSON 메시지와 액션을 처리하며, 외부 에이전트에 연결하거나 앱 사이의 상태를 동기화하지 않아요.
- **Updates**는 설치 앱에서 [서명된 OTA](ota/README.md)를 확인·다운로드하고 재시작해요. 같은 문서에 Cloudflare Pages용 피드를 준비하고 배포하는 명령을 적었어요. [데스크톱 패키징](DESKTOP.md)에 Linux `.deb`·`.tar.xz`와 Windows ZIP을 만드는 방법을 따로 정리했어요.

## 검증과 번들

같은 디렉터리에서 실행해요.

```sh
nsh check
nsh test
nsh test --target linux
nsh build --release
```

Linux 화면이 없는 환경에서는 Xvfb와 D-Bus를 준비한 뒤 `xvfb-run -a env GDK_BACKEND=x11 GSK_RENDERER=cairo dbus-run-session -- nsh test --target linux`로 GTK 호스트 테스트를 실행할 수 있어요.

Linux x86_64에서 `nsh 0.8.1 (98b97b1)`로 확인했어요. 테스트는 Settings, 카탈로그, A2UI를 같은 앱에서 검증해요. 설치한 GTK 앱에서는 로컬 서명 피드를 내려받아 빌드 1에서 빌드 2로 바꾸고, 변조한 매니페스트와 패키지를 거절하는지도 확인했어요. Android, iOS, iPadOS에서는 설정 화면 실행을 확인했어요. Windows는 x64 ZIP을 생성했지만 실제 Windows에서의 실행은 확인하지 않았어요.

번들 진입점은 `nsh.json`의 `App.tsx`예요. `nsh build --release`는 `.nsh/out/`에 `bundle.js`와 QuickJS 바이트코드 `bundle.nshc`를 만들어요. OTA 패키지도 같은 진입점을 사용해요.
