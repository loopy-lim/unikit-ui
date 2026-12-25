# CSS로 Reanimated 모션 작성하기

일반 uniwind와 Reanimated 4가 설정된 앱에서 **모션만** 이 경로로 처리해요. Rust로 작성된 Lightning CSS가 빌드 머신에서 파싱하고 UniKit CLI가 타입이 있는 TS 파일을 만들어요. 앱 바이너리에 Rust나 CSS 파서를 넣지 않고 Reanimated가 네이티브에서 프레임을 갱신해요. Pro 전체, 임의의 CSS, RN 레이아웃 엔진을 대체하는 기능은 아니에요.

```css
@keyframes travel {
  from { transform: translateX(0px); }
  to { transform: translateX(128px); }
}
.motion-travel { animation: travel 1s linear infinite alternate; }
.motion-fade { transition: opacity 200ms ease-in-out; }
```

1. 위처럼 **모션 전용 파일** `motion.css`를 만들어요. 웹 글로벌 CSS에서 `@import './motion.css';`로 읽고, 웹에서는 `@media (prefers-reduced-motion: reduce)` 안에서 `animation: none`·`transition: none`을 설정해요. 해당 미디어 쿼리는 컴파일 입력이 아닌 글로벌 CSS에 넣어요.
2. `bun add -d lightningcss@~1.30.1` 후 `bun run unikit-motion-css motion.css motion.generated.ts`를 실행해요. 원본이 바뀔 때 다시 실행하고 CI에서는 같은 명령에 `--check`를 붙여 생성물 불일치를 실패로 처리해요. Expo 쇼케이스에서는 `cd apps/expo && bun run build:motion`이에요.
3. 앱 진입점에서 렌더 전에 한 번 설치해요.

```tsx
import { installReanimatedMotion } from "@unikit-bridge/ui/motion";
import sheet from "./motion.generated";

installReanimatedMotion(sheet);
```

4. UniKit `View`에 `className="motion-travel"`, 또는 `className="motion-fade" style={{ opacity: dim ? 0.2 : 1 }}`을 지정해요. 기본 색·크기·테마·상태 스타일은 기존 uniwind/웹 Tailwind가 담당해요. 네이티브는 시스템 동작 줄이기를 따르고, RN `Animated` 제스처 노드를 가진 뷰는 두 드라이버를 섞지 않으므로 모션 CSS가 필요하면 별도의 자식 `View`에 적용해요. Android 쇼케이스에서 `unikitexpo:///motion-css`로 직접 열어볼 수 있어요.

| 위치 | 지원 범위 |
|---|---|
| 선택자 | `.motion-*` 단일 클래스, 쉼표로 나열 가능. 같은 요소가 여러 규칙과 일치하면 CSS 파일 순서를 따름 |
| `@keyframes` | `from`, `to`, `0%`–`100%`. `opacity`, `transform`의 `translateX/Y(px)`, `scale`, `scaleX/Y`, `rotate(deg/rad/grad/turn)` |
| `animation` | 클래스당 한 애니메이션을 shorthand로 선언. 시간·지연·방향·반복·채움·재생 상태 및 기본 CSS easing 키워드 |
| `transition` | `opacity`, `transform`, `background-color`, `border-color`. 쉼표로 여러 속성, 각각 시간·지연·easing 지정 가능 |

`var()`, 접두사, 미디어 쿼리, 의사 클래스, 다중 애니메이션, longhand와 지원 목록 밖의 선언은 입력에서 허용하지 않아요. 웹 전용 규칙은 웹 CSS에 두세요. 설치하지 않은 앱에서 사용자 모션 클래스만으로 네이티브 애니메이션이 생기지는 않아요. 모바일에 Reanimated가 없는 경우 이 기능을 JS OTA만으로 켤 수도 없어요.
