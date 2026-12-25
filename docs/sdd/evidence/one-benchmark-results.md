# One vs Expo(Metro) 빌드 속도 벤치마크 — 결과 (2026-11-28/29)

측정 차량: `apps/one`(One 2.24.0, vxrn) ↔ `apps/expo`(Expo 58, Metro) — 동일 워크스페이스, 동일 컴포넌트 라이브러리(@unikit-bridge/ui), 동일 화면(a2ui 데모, 카탈로그 61종).

프로토콜: 지표별 5회 교차 반복(A,B,A,B…), 콜드 조건, 중앙값(min–max). 재현 스크립트 `run-bench.mjs`·`web-timing.mjs`(같은 디렉터리).

콜드 조건:
- Metro: `expo start --clear` + `/tmp/metro-cache`·`/tmp/haste-map-*` 삭제, export는 매 라운드 동일 클리어
- One: `apps/one/node_modules/.vite`·`.vxrn` 삭제 후 서버/빌드 기동
- 검증: 모든 번들 HTTP 200 + 바이트 수 + `A2UI_DEMO_MESSAGES` 그래프 포함 grep, 웹은 본문 텍스트 렌더 확인(ok=True) — metro 웹 1차 시도는 엔트리 해석 실패로 ok=False 전 라운드 → 무효 처리 후 재측정

환경: 32코어 Linux, bun 워크스페이스(hoisted), 측정 중 load average 기록(최고 1분 평균 19.66 — metro export 다중 워커 기인). Gradle·네이티브 빌드는 One으로도 동일(One도 RN CLI gradle 사용 — 실측 첫 빌드 4m15s).

## M1 — 콜드 dev 번들 (android)

| 측정 | Metro(Expo) | One(vxrn) |
|---|---|---|
| 서버 기동(중앙값) | 0.65s | 3.32s |
| 번들 요청(중앙값) | 3.21s (2.94–5.60) | 3.74s (3.34–5.08) |
| 합계 | **3.86s** | **7.06s** |
| dev 번들 크기 | 12.0MB | 14.1MB |

→ 콜드 dev 시작은 **Metro가 ~1.8배 빠름**. One의 기동 3.3s는 vite dep-optimize 콜드 스캔, 번들 3.7s도 metro 대등(rolldown). HMR/웜 리스타트는 별도 지표(미측정).

## M2 — 콜드 프로덕션 번들 (android)

| 측정 | Metro(expo export) | One(one build) |
|---|---|---|
| 벽시계(중앙값) | 17.96s (15.47–24.37) | **2.17s (2.01–2.83)** |
| 산출물 | 5.93MB Hermes hbc | 3.22MB JS |

→ **One이 ~8.3배 빠름**. metro 쪽에 Hermes 바이트코드 컴파일 포함(hbc는 기기 파싱 비용을 빌드로 선이행 — 산출물 형식이 다름). One 산출물은 일반 JS(기기에서 Hermes가 처리).

## M3 — 웹 dev 콜드 (같은 화면, 브라우저 load 이벤트)

| 측정 | Metro(/demo/a2ui) | One(/) |
|---|---|---|
| 서버 기동(중앙값) | 0.34s | 2.63s |
| 첫 페이지 로드(중앙값) | 6.76s (6.64–6.97) | **0.41s (0.41–0.45)** |
| 합계 | 7.10s | **3.04s** |

→ **One이 ~2.3배 빠름**(웹은 react-dom + Tailwind 순수 그래프, rnw 미포함 — 브리지 원칙 준수).

## M4 — 네이티브 dev 웜 (android, 프라이밍 후 5회 교차·중앙값)

측정 조건: 캐시 유지(클리어 없음) 1회 프라이밍 후, 서버 재기동·같은 URL 재요청·파일 변경(rename 토글) 후 리빌드. 스크립트 `native-warm.mjs`.

| 측정 | Metro(Expo) | One(vxrn) |
|---|---|---|
| 웜 재시작(기동+첫 번들) | **1.26s** (0.60+0.66) | 4.86s (1.96+2.90) |
| 같은 URL 재요청 | 0.106s | **0.009s** |
| 파일 변경 후 증분 리빌드 | **0.013s** (0.012–0.015) | 1.367s (1.331–1.715) |

→ **네이티브 dev 루프는 Metro가 전반 우세**(웜 재시작 3.9배·증분 리빌드 약 100배 빠름). One의 증분은 파일 1건 변경에도 네이티브 번들 전체를 다시 생성(vxrn 파이프라인 구조). 캐시된 번들 재요청(기기 재요청 경로)만 One이 12배 빠름.

측정 방식 비대칭(보고 필수): metro 증분 리빌드는 서버 로그의 `Bundled Xms (1 module)` 시간으로 측정 — expo-server의 HTTP 응답 캐시가 같은 URL 재요청에 스테일 바이트를 반환해 HTTP 검증이 불가(nonce·lazy 등 파라미터로도 우회 안 됨, 실기기 클라이언트는 웹소켓 푸시로 수신). One은 HTTP 재요청 실측 + 번들 내 변경 문자열 grep으로 검증(전 라운드 통과). 타당성: metro “(1 module)” 빌드 라인은 토글 직후 1건만 발생(10/10 라운드).

유효성 교훈(재현 시 필독): 번들 내 "A2UI v1.0"은 @a2ui/web_core 문서 주석에도 4회 등장 — 문자열 포함 검증은 `children: "A2UI v1.x"`(metro)·`A2UI v1.x · One`(One) 문맥으로 해야 하고, 같은 inode 재기록(writeFileSync)은 metro 워처가 못 볼 수 있어 임시파일+rename으로 변경해야 한다.

## 종합

- 프로덕션 번들 8.3배 · 웹 dev 콜드 2.3배 — «훨씬 빠르다(≥2배)» 기준 충족 (2 지표)
- 네이티브 dev 루프(콜드·웜 재시작·증분 리빌드)는 Metro 우세 — One 마이그레이션 시 네이티브 개발 체감 저하 가능 (증분 리빌드 약 100배 차)
- Gradle/네이티브 빌드 시간은 양쪽 동일(프레임워크 무관)

## 호환성 체크리스트 (apps/expo → One 마이그레이션)

- **uniwind 네이티브 미지원(#988) → 우회 성공**: `apps/one/scripts/gen-uniwind-native.ts`가 uniwind 내부 컴파일러(compileNativeCSS)로 네이티브 CSS 페이로드를 `app/uniwind-native.gen.js`로 코드젠(metro transformer의 `Uniwind.__reinit(rt => …, themes, fingerprint)` 계약 재현). `_layout.native.tsx`(.native 확장 분기)에서만 import — 웹 그래프 무오염(웹 감사: JS 모듈 115개, rnw/uniwind 0건).
- **핵: node_modules/uniwind/tsconfig.json**(bun이 `@/` alias를 uniwind 내부까지 해석하도록 주입 — 재설치 시 소실, gen 스크립트 재실행 시 재주입 필요)
- **expo-router**: 데모 화면은 무의존 이식 가능. apps/expo 전체 라우팅은 one 라우터(Slot 파일규약)로 재작성 필요
- **expo-* 모듈**: apps/expo 의존 중 @expo/ui 등 expo 전용 모듈은 One에서 미검증. op-sqlite·nitro-image·worklets·reanimated는 One 앱에서 autolink·구동 확인(그라들 로그·에뮬레이터 실증)
- **uniwind-types.d.ts**: metro adapter가 생성하던 타입 — One에서는 기존 커밋본 유지로 해결(웹 vite 플러그인 제거 구조)
- **에뮬레이터 실증**: AVD unikit(emulator-5554)에서 앱 구동·카탈로그 61종 렌더·스타일 적용 확인(`one-android-emulator.png`)
