// ui-sdk 계약 프로브 러너 — 섹션 본문은 probe/ 모듈의 run()에 있고 순서대로
// await한다(커널 전역 상태가 섹션 순서를 가정 — top-level await 형제 인터리브
// 금지). 공통 설치·헬퍼와 원래 단일 파일의 머리주석(목적·근거)은
// probe/harness.ts에 살아 있어요. 실행: packages/unikit에서 `bun run probe:ui-sdk`
import { finishProbe } from "./probe/harness";
import { run as runEarly } from "./probe/sections-1-3";
import { run as runPrimitives } from "./probe/sections-4-7";
import { run as runAgentPopup } from "./probe/sections-8-9";
import { run as runInputForm } from "./probe/section-10";
import { run as runKeysGestures } from "./probe/sections-11-12";
import { run as runModality } from "./probe/section-13";
import { run as runCatalogKeys } from "./probe/sections-14-15";
import { run as runDisclosure } from "./probe/section-16-disclosure";
import { run as runCatalogBindings } from "./probe/section-17-catalog-bindings";
import { run as runNativeSurfaces } from "./probe/section-18-native-surfaces";

await runEarly();
await runPrimitives();
await runAgentPopup();
await runInputForm();
await runKeysGestures();
await runModality();
await runCatalogKeys();
await runDisclosure();
await runCatalogBindings();
await runNativeSurfaces();

finishProbe();
