# CSS 모션 경로 A/B

[일반 사용법](../../packages/unikit/docs/motion-css.md)과 별개의 부하 검사예요. 앱 소스나 운영 설정에 넣을 필요는 없어요. 같은 릴리스 APK의 `/motion-load`에서 `preset`은 기존 `animate-pulse` 드라이버, `css`는 `pulse.css`로 컴파일한 클래스예요. 둘 다 Reanimated 4로 96개 뷰의 opacity를 1 → 0.5 → 1로 2초마다 반복해요. **Uniwind Pro 대비 벤치마크가 아니에요.**

## 재현

1. [Starlight 실험](../starlight/README.md)의 릴리스 빌드에서 만든 **격리된 복사본**을 사용해요. 이 비교는 그 앱의 ID·스킴만 재사용하며 Starlight 행이나 JNI는 사용하지 않아요. `$RUN/ui/apps/expo`가 복사본의 Expo 앱이어야 해요.
2. 저장소 루트에서 아래처럼 실험 라우트를 넣고 번들을 다시 만들어요. Gradle이 작업공간 패키지 변경을 놓치지 않도록 해당 복사본의 생성된 Hermes 번들을 제거해요.

```bash
app="$RUN/ui/apps/expo"
cp experiments/motion-css/motion-load.tsx "$app/app/"
{ cat apps/expo/motion.css; cat experiments/motion-css/pulse.css; } > "$app/motion.css"
node packages/unikit/tools/motion-css.cjs "$app/motion.css" "$app/motion.generated.ts"
rm -f "$app/android/app/build/generated/assets/react/release/index.android.bundle"
(cd "$app/android" && NODE_ENV=production CI=1 ./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64)
```

3. [제한된 AVD 실행 절차](../starlight/README.md#cpu를-제한한-android-화면-비교)대로 `unikit`을 5554에 띄우고 위 APK를 설치해요. 밝은 테마, 기본 배율(780×1688, 320dpi), 동작 줄이기 해제 상태여야 해요. `python3 experiments/motion-css/verify-load.py /tmp/motion-load.csv`로 실행해요(ImageMagick `magick` 필요). 끝나면 실험 앱을 제거하고 해당 에뮬레이터를 꺼요.

## 측정 결과

Android API 35 x86_64, SwiftShader, 60Hz, 2 vCPU, RAM 2560MiB, 서비스 전체 CPU 150% 제한이에요. 앱 프로세스를 매번 재시작하고 순서를 바꿨어요. 워밍업 1쌍을 제외한 각 6회의 중앙값(최소–최대)이에요. [원자료](run-android.csv).

| 지표 | 기존 프리셋 | 작성한 CSS |
|---|---:|---:|
| 첫 렌더 → 마지막 뷰 `onLayout` 콜백 | 24.5ms (21–37) | 31.5ms (24–38) |
| 3초 재생 중 `gfxinfo` 프레임 p95 | 65ms (53–65) | 65ms (53–65) |

두 경로 모두 14회 전부에서 프레임이 생성됐고, 프레임 측정 **후**에 찍은 화면에서 첫 타일의 실제 밝기가 변했어요. 첫 렌더 지표는 픽셀 표시 시간이 아니에요. 프레임 시간이나 시작 시간 개선을 보여주지 않았어요. 양쪽 모두 동일한 Reanimated 렌더러를 쓰고, 이 비교는 앱의 렌더러·GPU·컴파일러 비용을 개별 분리하지 않아요. 실기기·iOS 결과로 일반화할 수 없어요.

별도 `/motion-css` 화면 녹화에서 점의 좌표가 바뀌고 버튼 탭 후 막대에 중간 밝기가 생기는지 확인했어요. 시스템 동작 줄이기에서는 점이 한 좌표에 머물고 막대는 중간값 없이 목표 밝기로 바뀌었어요. 웹 정적 export에서도 Chromium으로 키프레임의 transform 변화·버튼 탭 후 opacity·`prefers-reduced-motion` 정지를 확인했어요.
