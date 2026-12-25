# NSH 데스크톱 패키징

기존 Tauri 앱이나 `@unikit-bridge/ui`의 패키지 진입점은 바꾸지 않아요. 데스크톱 NSH 예제는 `experiments/nsh-settings`에서 별도로 설치해요. 아래 명령은 NSH 0.8.1을 기준으로 해요.

## Windows x64

Windows 10 1809 이상 또는 Windows 11에서 실행해요. 실제 Win32 호스트에서 UI를 검증하고 ZIP을 생성하려면 이 폴더에서 다음을 실행해요.

```powershell
nsh check
nsh test --target windows
nsh package --target windows --out .nsh/out/windows
```

`UniKit Settings.zip`을 푼 뒤, `nsh` 폴더를 실행 파일 옆에 둔 상태로 `UniKit Settings.exe`를 열어요. Inno Setup 6가 있으면 `nsh package`가 `.iss`에 더해 `-setup.exe`도 생성해요. Windows 실행 파일의 코드 서명은 별도로 해야 해요. OTA의 TSX 서명과 Windows 실행 파일 서명은 다른 절차예요.

Linux에서도 같은 버전의 NSH Linux CLI와 `nsh-windows-x86_64.zip`에 들어 있는 Windows 런타임을 `NSH_RUNTIME`으로 지정해 Windows ZIP을 만들 수 있어요. 생성된 실행 파일의 PE x64 형식, 포함 번들, OTA 신뢰 설정은 Linux에서 확인할 수 있지만, 실제 Windows의 설치·실행·입력·OTA 검증을 대신하지는 못해요.

## Linux x64

이 폴더에서 GTK 4와 WebKitGTK 6 개발 라이브러리가 있는 빌드 환경을 사용해요. 앱은 WebView를 띄우지 않지만 NSH 0.8.1의 기본 Linux 실행 파일에는 WebKitGTK 런타임 의존성이 있어요.

```sh
nsh package --target linux --format deb --out .nsh/out/linux
XZ_OPT='-T2 -6' tar -cJf '.nsh/out/linux/UniKit Settings.tar.xz' \
  -C .nsh/out/linux 'UniKit Settings'
```

`.deb`는 Debian 계열 패키지 관리자용이고, `.tar.xz`는 풀어서 실행하는 아카이브예요. NSH 릴리스의 `nsh-linux-app.link`가 있으면 NSH가 앱에서 쓰지 않는 모듈을 제외해 다시 링크해요. 로그가 `kept the prebuilt runner`라면 용량을 줄인 빌드가 아니므로 링크 경고를 확인해요. OS 패키지에 링크 라이브러리를 설치할 수 없는 환경에서는 `NSH_LLD`에 `rust-lld`를 실행하며 해당 라이브러리 경로를 `-L`로 넘기는 래퍼를 지정할 수 있어요.

## OTA와 설치 파일

[OTA 준비 도구](ota/README.md)에 `both`를 지정하면 Linux·Windows 설치 앱에 같은 공개키와 피드를 넣고, 두 앱이 같은 서명된 `.nshpkg`를 받게 해요. Linux `.deb`와 `.tar.xz`, Windows ZIP은 초기 설치용이에요. 그 뒤 TSX만 바뀌면 설치 파일 전체를 다시 받을 필요가 없어요. NSH 런타임이나 기존 설치 파일에 없는 네이티브 기능이 필요하면 설치 파일을 다시 배포해야 해요.
