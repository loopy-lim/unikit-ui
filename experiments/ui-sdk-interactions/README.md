# UI SDK 네이티브 조작 테스트

테스트 소스와 빌드 도우미는 이 디렉터리에 두고, 스크린샷·로그·JUnit은 `e2e-evidence/ui-sdk-interactions/`에 따로 저장해요. 원본 결과물은 Git에 포함하지 않아요. 요약 결과와 남은 작업은 [TODO](TODO.md)에 기록해요.

| 테스트 | 실제로 확인하는 범위 |
|---|---|
| `existing-demo-flows/`, `flows/disclosure.yaml`, `flows/native-surfaces.yaml` | Expo 데모에서 버튼을 누르고, 입력하거나 드래그한 뒤 화면 결과를 검사해요. 화면 키 패드는 하드웨어 키보드를 대신하지 않아요. |
| `flows/workbench-*.yaml` | 테스트 전용 React Native 버튼과 입력을 SDK 슬롯에 연결해 상태를 확인해요. 완성 컴포넌트의 모든 UI나 변형을 검증하는 것은 아니에요. |
| `flows/sdk-events.yaml` | 기기에서 별도 버튼으로 SDK 합성 이벤트 시나리오를 실행해요. 네이티브 입력기·제스처 결과로 집계하지 않아요. |
| `bun run probe:ui-sdk` (`packages/unikit`) | 별도의 계약 검사예요. 슬롯 연결이 화면 조작 통과를 의미하지 않아요. |

## 실행

1. 테스트에 사용할 별도 체크아웃의 Expo(Android/iOS) 네이티브 프로젝트를 준비하고 의존성을 `bun install --frozen-lockfile`로 설치해요. 이어서 테스트 사본에만 `(cd apps/expo && bun add --exact @formatjs/intl-numberformat@10.2.0)`을 실행해요.
2. `bash experiments/ui-sdk-interactions/stage.sh install /path/to/checkout`으로 테스트 전용 홈과 Workbench 라우트를 복사해요. 기존 홈은 백업돼요. 이 상태의 빌드를 배포하지 않아요.
3. 저장소의 Android/iOS Expo 빌드 절차를 실행한 뒤 대상 에뮬레이터 또는 시뮬레이터를 명시해 설치해요.
4. 저장소 루트에서 `work`를 빈 작업 폴더로 정해요. 아래 명령을 `platform=android`와 `platform=ios`로 한 번씩 실행해요. `SERIAL`은 해당 기기의 식별자예요.

```sh
suite=experiments/ui-sdk-interactions
work=e2e-evidence/ui-sdk-interactions-work
out=e2e-evidence/ui-sdk-interactions
platform=android
mkdir -p "$work"
maestro --device "$SERIAL" test "$suite"/flows/*.yaml "$suite"/existing-demo-flows/*.yaml \
  --test-output-dir "$work/$platform-final" --format junit --output "$work/$platform-final.xml" \
  >"$work/$platform-final.log" 2>&1
```

5. 양쪽 결과를 모은 뒤 카탈로그와 보고서를 생성해요. 플랫폼별 JUnit과 로그도 `$out/android`와 `$out/ios`에 복사돼요.

```sh
bun -e 'import { SDK_CATALOG } from "./packages/unikit/src/behaviors/ui-sdk-catalog.ts"; console.log(JSON.stringify(SDK_CATALOG.map(entry => entry.sdk)))' >"$work/catalog.json"
python3 -B "$suite/report.py" "$work" "$out"
```

6. `bash experiments/ui-sdk-interactions/stage.sh remove /path/to/checkout`으로 일반 앱 홈을 복원하고 테스트 라우트를 제거해요.

iPhone 17(x86_64) VM에서 Xcode 26.0을 쓸 때는 [`expo-jsi-xcode26-simulator.patch`](expo-jsi-xcode26-simulator.patch)를 **VM 테스트 사본**에만 적용했어요. 이 테스트의 결과는 패치 없는 iOS 제품 빌드가 통과했다는 뜻은 아니에요.

## Number Input 재현

이 테스트의 iOS Hermes는 `Intl.NumberFormat.prototype.formatToParts`를 제공하지 않아요. SDK는 첫 스텝에서 현재 입력을 파싱할 때 이 메서드를 호출해요. Workbench는 메서드가 없을 때만 Number Input 케이스를 열기 전에 FormatJS를 로드해요. 영어 로캘을 쓰는 테스트 전용 보완이며, 라이브러리나 일반 앱에는 적용하지 않아요.

의존성을 설치한 테스트 사본에서 아래 명령을 각각 실행해요. 첫 명령은 `formatToParts` 호출에서 `TypeError`로 실패해야 해요. 다음 두 명령은 실제 SDK 슬롯에 합성 클릭을 보내 값 `4 → 6 → 4`와 `onValueCommit`의 값·이유·순서를 확인해요. 이 검사는 iOS 앱이 살아 있는지 확인하지 않으므로 별도로 `flows/workbench-inputs.yaml`을 시뮬레이터에서 실행해요.

```sh
probe=experiments/ui-sdk-interactions/number-input-probe.ts
bun run "$probe" unpatched-apple-intl
bun run "$probe" apple-intl
bun run "$probe" native-intl
```
