# 서명된 NSH OTA

OTA는 설치된 Linux·Windows 실행 파일을 바꾸지 않고 TSX 번들만 교체해요. NSH 런타임이나 초기 설치 앱에 링크하지 않은 네이티브 기능이 필요해지면 설치 파일도 다시 배포해야 해요. 앱 상단의 **Updates**에서 확인, 다운로드·검증, 재시작을 각각 실행해요. `nsh run`에는 설치 시 고정하는 신뢰 루트가 없어서 업데이트가 비활성화돼요. NSH 런타임이 매니페스트 서명, 패키지 해시, 릴리스 인증서, 앱 ID와 빌드 번호를 검증해요.

## 로컬에서 재현

`experiments/nsh-settings/`에서 NSH 0.8.1과 Bun으로 실행해요. 키는 작업 트리 밖의 새 디렉터리에 만들어요. 아래 키는 로컬 테스트에만 써요.

```sh
umask 077
keys=$(mktemp -d)
nsh keygen "$keys/root"
nsh keygen "$keys/release"
nsh keygen "$keys/update"
nsh certify --root "$keys/root.secret" --key "$keys/release.pub" \
  --apps dev.unikit.nshsettings.local --out "$keys/release.cert"
bun ota/prepare.mjs http://127.0.0.1:18794/latest.json "$keys" 0.1.1 2 both
```

`prepare.mjs`가 출력한 `Feed`와 `Installer` 경로를 사용해요. 마지막 인자는 `linux`(기본), `windows`, `both` 중 하나예요. `both`는 두 설치 파일에 같은 피드 URL과 신뢰 키를 넣고, TSX 패키지는 한 번만 서명해요. 한 터미널에서 피드를 열어요.

```sh
python3 -m http.server 18794 --bind 127.0.0.1 --directory '<Feed>'
```

다른 터미널에서 새 앱 데이터 디렉터리로 설치 앱을 실행해요.

```sh
export XDG_DATA_HOME=$(mktemp -d)
'<Installer>/linux/UniKit Settings/UniKitSettings'
```

1. **Updates**를 열어 설치 빌드와 실행 빌드가 모두 1로 표시되는지 확인해요.
2. **Check for update → Download and verify → Restart to update**를 차례로 눌러요. 재시작 후 **Updates**를 다시 열어 실행 빌드가 2, 설치 빌드가 1인지 확인해요. 같은 피드를 다시 확인하면 더 최신 빌드가 없다고 나와요.
3. 새 앱 데이터 디렉터리에서 피드 사본의 `latest.json`에 공백을 추가하거나 `.nshpkg`에서 한 바이트를 바꿔 재실행해요. 각각 매니페스트 확인과 패키지 다운로드 단계에서 거절돼요. 원본 피드는 수정하지 않아요.

Windows에서는 `installer/windows/UniKit Settings.zip`을 풀고 `UniKit Settings.exe`를 실행한 뒤 같은 **Updates** 절차를 따라요. `nsh test --target windows`는 실제 Windows에서 Win32 개발 호스트로 UI를 실행해요. [데스크톱 패키징](../DESKTOP.md)에 런타임과 도구가 없는 경우의 재현 방법을 적었어요.

## Cloudflare Pages에 피드 배포

전용 Direct Upload 프로젝트 `unikit-ui-nsh-ota`만 사용해요. 기존 `unikit-ui` 프로젝트와 커스텀 도메인은 수정하지 않아요. Pages는 피드와 서명 파일, `.nshpkg`만 제공해요. Linux·Windows 설치 파일은 Pages에 올리지 않아요.

1. 계정 범위를 제한한 Cloudflare Pages Edit API 토큰으로 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`을 환경에 주입해요. 저장소 파일이나 셸 기록에 적지 않아요.
2. 대상 프로젝트가 없는 경우에만 저장소 루트에서 `bun x wrangler pages project create unikit-ui-nsh-ota --production-branch main`을 실행해요. 할당된 `pages.dev` 주소를 확인해요.
3. 운영용 루트·릴리스·매니페스트 키는 로컬 테스트 키와 분리해요. `nsh certify`로 릴리스 키에 `dev.unikit.nshsettings`만 허용하고, `root.secret`은 오프라인에 보관해요. `prepare.mjs`에는 `root.pub`, `release.cert`, `release.secret`, `update.pub`, `update.secret`만 필요해요.
4. `experiments/nsh-settings/`에서 아래 명령을 실행해요. `release-…`은 `prepare.mjs`가 알려 준 실제 릴리스 디렉터리로 바꿔요. 다음 릴리스에는 배포한 패키지보다 큰 빌드 번호를 사용해요.

```sh
bun ota/prepare.mjs https://unikit-ui-nsh-ota.pages.dev/latest.json "$keys" 0.1.1 2 both
bun ota/deploy.mjs .nsh/ota/release-… --verify-only
bun ota/deploy.mjs .nsh/ota/release-…
```

배포 도구는 설치 앱의 공개키로 매니페스트를 검증하고, 패키지 신뢰 루트는 하나로 고정해요. 현재 운영 피드가 있으면 더 낮은 빌드나 내용이 달라진 같은 빌드를 거절해요. 운영 패키지와 새 패키지 모두 같은 루트로 검증되므로 기존 설치 앱이 새 패키지를 신뢰하지 못하는 릴리스도 막아요. 릴리스 키는 이 루트로 다시 인증할 수 있어요. 루트 자체를 교체하려면 새 설치 앱과 별도 전환 절차가 필요해요. 동시 배포는 피하고 하나의 릴리스 작업만 실행해요. 허용된 네 파일을 업로드한 뒤 실제 HTTPS에서 매니페스트와 서명, 패키지를 받아 로컬 파일과 일치하는지 확인해요. 앱의 신뢰 루트와 URL은 설치 시 고정되므로 같은 피드로 업데이트하려면 처음부터 해당 HTTPS 주소로 패키징한 앱을 설치해야 해요. 새 앱 빌드 없이 OTA 패키지만 배포하려면 [NSH OTA 릴리스 절차](https://nsh.dev/docs/ota-updates/)의 `nsh publish`와 `nsh update-manifest --package` 명령을 사용해요.
