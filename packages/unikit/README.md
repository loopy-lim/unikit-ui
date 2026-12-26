# @unikit-bridge/ui

One typed component set that **renders React Native views on native and plain DOM on web** — the same `className` strings, the same look, no platform branches in your code.

- **Native (iOS/Android)** — `View` and `Text` render React Native hosts directly. `Pressable`, `TextInput`, and `Image` use [React Strict DOM](https://facebook.github.io/react-strict-dom/) adapters. [uniwind](https://uniwind.dev) styles the native hosts.
- **Web (React DOM)** — precompiled React Strict DOM primitives render `div`/`span`/`button`/`input`. **Standard Tailwind CSS v4** still styles them. Your app does not need react-native-web or a StyleX plugin.
- **Design tokens as a single source of truth** — light/dark themes are CSS variables generated from one `tokens.ts`; switching schemes is instant on both platforms (`UnikitThemeProvider`).
- **shadcn-style variants** — built with `class-variance-authority`; `cn()` (clsx + tailwind-merge) is exported for custom styling.

## How the bridge works

`@unikit-bridge/ui/primitives` resolves through [package export conditions](https://nodejs.org/api/packages.html#conditional-exports):

| Platform | Condition | Implementation |
|---|---|---|
| Metro (React Native) | `react-native` | React Native hosts + uniwind; RSD adapters for controls and images |
| webpack / Turbopack / Vite (web) | `default` | Precompiled React Strict DOM → native HTML + standard Tailwind CSS |

Components import from that one entry point; each bundler picks its side. RN-specific props (`hitSlop`, …) are ignored on web, and web-idiom props (`disabled`, `onChangeText`, …) are translated on native.

Besides renderer primitives (`View`, `Text`, `Pressable`, `TextInput`, `Image`, `ScrollView`, `SectionList`, `Select`, `Portal`, …), the same entry exposes app-level APIs with web fallbacks so screen code never imports `react-native` directly — one source renders on web (including Tauri's WebView) and native:

```tsx
import {
  KeyboardAvoidingView, // web: transparent View (browser viewport handles the keyboard)
  Platform,             // web: { OS: "web" }
  Dimensions,           // web: window/screen size + resize subscription
  Share,                // web: navigator.share (resolves "dismissed" when unsupported)
} from "@unikit-bridge/ui/primitives";
```

On native these re-export the RN implementations; `SectionList` accepts the RN subset (`sections`, `renderItem`, `renderSectionHeader`, `keyExtractor`, `List{Header,Empty,Footer}Component`, `stickySectionHeadersEnabled` — sticky via `position: sticky` on web — and `windowSize` to tune the native render window while web renders all rows).

### Motion values — gesture tracking off the JS thread

`createMotionValue(initial)`, `motionAdd/Subtract/Multiply/Divide`, `motionMap(value, inputRange, outputRange)` (clamped) and `useDrag({ track: { axis: "x" | "y", map? } }).offset` are platform-neutral motion values. Pass one anywhere a `View` style accepts `translateX`, `translateY`, `scale`, `scaleX`, `scaleY` or `opacity`. On native they become RN `Animated` nodes, so the position keeps following the finger while the JS thread is busy (`offset` records the touch-start coordinate natively and is reset to 0 after `onEnd`; `get()` returns the JS thread's last known value); on web the DOM style is updated through a subscription without a React re-render. Derived values are read-only; `createMotionValue(...).animateTo(target, { durationMs })` is the snap-back. A tracked view must be the touch target (RN delivers `onTouch*` only to the target) — give decorative children `pointerEvents="none"`. `Slider`, `Drawer` and the toast card use this path; `installReanimatedMotion()` keeps the Reanimated driver for everything else while such views stay on the RN core `Animated` path (Reanimated's `Animated.View` cannot attach RN `AnimatedEvent` handlers).

## Installation

```bash
bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge
```

Then add the engine side you need:

- **Native**: `bun add uniwind react-native react-strict-dom@0.0.55 lucide-react-native` (Tailwind v4 comes with uniwind's toolchain) — see the [uniwind setup](https://docs.uniwind.dev) (Metro `withUniwindConfig` + `global.css`).
- **Web**: `bun add tailwindcss lucide-react` (v4) and make sure your global CSS scans this package, e.g. `@source '../node_modules/@unikit-bridge/ui/src';`.

Icons come from Lucide via `@unikit-bridge/ui/primitives` (`CheckIcon`, `ChevronDownIcon`, …). Components never import Lucide directly — the bridge picks `lucide-react` or `lucide-react-native` through package export conditions.

### Required CSS (both platforms)

Add the token mapping + values to your global CSS (or install them via the shadcn registry: `bunx shadcn add <registry>/r/theme.json`):

```css
@import "tailwindcss";

/* web only — uniwind registers these itself */
@custom-variant dark (&:where(.dark, .dark *));
@custom-variant web (&:where(:root, :root *));

@theme inline {
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  /* … full 25-token mapping (19 semantic + 5 chart + radius) — see docs/tokens.md */
}

:root { --background: 0 0% 100%; /* … */ }
.dark { --background: 240 10% 3.9%; /* … */ }
```

On web, put this in the app that compiles your Tailwind CSS (e.g. `app/globals.css` in Next.js, added to `transpilePackages: ["@unikit-bridge/ui"]`). On native, put it in the `global.css` referenced by uniwind's `cssEntryFile`.

**Author native motion in a CSS file.** With Reanimated 4 configured and `lightningcss@~1.30.1` installed as a **dev dependency**, run `bun run unikit-motion-css motion.css motion.generated.ts`. At app startup, import the generated default export and pass it to `installReanimatedMotion(sheet)`. Import the same `motion.css` into your web stylesheet. `@keyframes reveal { from { opacity: 0 } to { opacity: 1 } } .motion-reveal { animation: reveal 250ms ease-out both }` now works on `<View className="motion-reveal" />`. Re-run the compiler when the CSS changes (`--check` for CI). Native respects Reduce Motion; provide a `prefers-reduced-motion` override in the web stylesheet. Only simple `.motion-*` classes on the UniKit `View` are supported; see [the exact CSS subset](docs/motion-css.md). No Rust toolchain, Pro subscription or parser in the app is required.

Web overlay entry animations (`unikit-backdrop-in`, `unikit-dialog-in`, sheet/popover variants — 7 classes, 6 keyframes, `prefers-reduced-motion` guard) are distributed as a registry style item: `bunx shadcn add <registry>/r/animations.json` merges them into the same global CSS, and `dialog`, `sheet`, `popover`, `drawer` and `alert-dialog` pull it in automatically. On native, `<UnikitThemeProvider>` mounts `<PortalHost>` so overlays animate on the UI thread with RN core `Animated` enter/exit transitions by default, and calling `installReanimatedMotion()` from `@unikit-bridge/ui/motion` upgrades native overlays and `transition-*` classes to `react-native-reanimated` 4.x CSS Animations & Transitions.

## Supported versions

React `^19` · RN `>=0.81` (CI-verified: 19.3 / 0.88.1, Expo SDK 58) · uniwind `>=1.13` · Tailwind CSS v4 · lucide `^1.71`. Optional peers: react-hook-form `^7`, react-native-svg `>=15`, @tiptap/* `^3` + react-native-webview `^14`, reanimated `>=4`. Chromium is auto-verified via screenshot regression; 0.x minors may break — see [CHANGELOG.md](CHANGELOG.md). Details: [docs/install.en.md](../../docs/install.en.md).

## Usage

Use `@unikit-bridge/ui/core` without `react-hook-form`. Import `Form` and its helpers from `@unikit-bridge/ui/form` after installing that peer. The original root entry still includes both sets of exports.

Wrap your app in the theme provider, then use the components — identical JSX on both platforms:

```tsx
import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui/core";

export default function App() {
  return (
    <UnikitThemeProvider defaultColorScheme="light">
      <Card>
        <CardContent className="gap-2">
          <Button onPress={() => {}}>Press me</Button>
        </CardContent>
      </Card>
    </UnikitThemeProvider>
  );
}
```

### Article filters and reading order

```tsx
import { ToggleGroup, ToggleGroupItem, ItemSequence } from "@unikit-bridge/ui/core";

export function ReadingList() {
  return (
    <>
      <ToggleGroup type="single" variant="line" defaultValue="all" accessibilityRole="group" accessibilityLabel="Category">
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="notes">Notes</ToggleGroupItem>
      </ToggleGroup>
      <ol>
        <li>
          <a href="/notes/parser" aria-current="page">
            <ItemSequence position={1} title="Reading a test file" current meta="6 min" />
          </a>
        </li>
      </ol>
    </>
  );
}
```

`ItemSequence` handles layout only. Wrap it in a link on the web or a `Pressable` on native. Pass the displayed number as `position`; `meta` accepts a string or a custom element. Metadata stacks below the title on native and narrow web layouts.

### Theming

```tsx
import { useUnikitTheme } from "@unikit-bridge/ui";

function ThemeToggle() {
  const { colorScheme, toggleColorScheme } = useUnikitTheme();
  return (
    <Button variant="outline" size="sm" onPress={toggleColorScheme}>
      {colorScheme === "light" ? "Dark" : "Light"} mode
    </Button>
  );
}
```

The provider holds both color scheme and color preset (`zinc` | `blue` | `emerald` | `amber`) and binds them to each engine: `Uniwind.setTheme()` on native, a `.dark` class on `<html>` on web, plus runtime preset overrides via `defaultPreset` and `useUnikitTheme().setPreset()` (propagated to Expo icons, charts, and the native editor). Prebuilt token presets (`themePresets`) and raw token access (`getThemeTokens`, `lightTokens`, `darkTokens`) are exported for advanced theming.

## Native Shell (NSH)

In an NSH 0.8.1 TSX app, install `bun add @unikit-bridge/ui@^0.8.0`. Import that subpath, not the React package root. NSH provides `nsh` and `nsh/base`; no React renderer, CSS build, or provider is needed.

```tsx
import { mount, signal, Text, View } from "nsh";
import { applyTheme, Button } from "@unikit-bridge/ui/nsh";

applyTheme();
mount(() => {
  const count = signal(0);
  return <View class="bg-background">
    <Text class="text-foreground">{count()}</Text>
    <Button title="Add one" onPress={() => count.set(count() + 1)} />
  </View>;
});
```

`applyTheme(): void` installs the default UniKit light and dark token sets in the app-wide NSH theme. Call it before mounting; NSH selects the active color scheme. `Button` takes only `title: string` (visible text and accessible name) and `onPress: () => void`. It does not accept React children, variants or `className`. The entry exports native counterparts for all 62 registry components, not React components or the demo app. Native controls use `class`, signals and NSH events. React props, compound parts and hooks are not interchangeable with this API.

Use the PascalCase registry name, e.g. `InputGroup`, `InputOTP`, `DropdownMenu`, `Menubar`. For `resizable`, compose `ResizablePanelGroup` and `ResizablePanel`; for `sonner`, wrap the screen in `Toaster` and call `useToast()` in a descendant. The returned function accepts `{ title, action?: { label, run } }` and returns a dismiss function. See the [catalog and compatibility table](https://github.com/loopy-lim/unikit-ui/tree/v0.8.0/experiments/nsh-settings/catalog) for working examples and the nine areas with narrower APIs, including forms, navigation, attachments and charts.

```tsx
import { signal } from "nsh";
import { Card, Checkbox, Chart } from "@unikit-bridge/ui/nsh";

function Summary() {
  const bars = signal(false);
  return (
    <Card title="Orders">
      <Checkbox label="Show bars" checked={bars()} onChange={(value) => bars.set(value)} />
      <Chart label="Daily orders" series="Orders" bars={bars()}
        data={[{ x: 1, value: 6 }, { x: 2, value: 12 }]} />
    </Card>
  );
}
```

From the repository root, `NSH_BIN=/path/to/nsh bash scripts/check-nsh-consumer.sh` checks the registry imports, builds the packed consumer and runs headless theme, button and catalog tests.

## Components — 62 universal components

The full shadcn/ui catalog (new-york-v4, 61 items) ported to one source that renders on web and native alike, plus one original component:

- **Basics (5)** — `Button` · `Card` (+ Header / Title / Description / Content / Footer) · `Input` · `Label` · `Badge`
- **Forms (14)** — `Checkbox` · `RadioGroup` · `Switch` · `Toggle` · `ToggleGroup` · `Textarea` · `Select` · `NativeSelect` · `Slider` · `Calendar` · `InputOTP` · `InputGroup` · `Form` (react-hook-form integration, optional peer) · `EditorToolbar` (original — tiptap toolbar skin; the editor engine stays app-owned)
- **Overlays & menus (13)** — `Dialog` · `AlertDialog` · `Sheet` · `Drawer` · `Popover` · `HoverCard` · `Tooltip` · `DropdownMenu` · `ContextMenu` · `Command` · `Combobox` · `Menubar` · `NavigationMenu` — portaled via the built-in overlay layer (`Portal`, anchored positioning, focus trap, dismiss)
- **Feedback & data (7)** — `Alert` · `Avatar` · `Empty` · `Skeleton` · `Table` · `Spinner` · `Sonner` (toast)
- **Data viz & composites (3)** — `Chart` (declarative bar/line/area series — see below) · `Carousel` · `Sidebar`
- **Messaging (5)** — `Message` · `MessageScroller` · `Bubble` · `Attachment` · `Marker`
- **Navigation & layout (15)** — `Tabs` · `Accordion` · `Collapsible` · `Breadcrumb` · `Pagination` · `Progress` · `Separator` · `AspectRatio` · `Kbd` · `Field` · `Item` · `ButtonGroup` · `ScrollArea` · `Resizable` · `Direction`

All components accept a `className`, forward refs, and forward variant helpers (`buttonVariants`, `cardVariants`, …) for composition. Per-component props, variants and accessibility behavior are documented in [`docs/components.md`](../../docs/components.md) (Korean); porting decisions are recorded in [`docs/roadmap-components.md`](../../docs/roadmap-components.md), `docs/sdd/`, and the introducing commits (sources are comment-free since 2026-11-28).

### Chart — separate entry point

`Chart` is the one component excluded from the main barrel so the chart dependency tree never leaks into the main bundle (Metro safety). `@unikit-bridge/ui/chart` exports both the declarative chart components (`ChartContainer`, `ChartBarSeries`, `ChartLineSeries`, `ChartAreaSeries`, `ChartPieSeries`, `ChartRadialSeries`, `ChartTooltip`, `ChartLegend`, `ChartReferenceLine`, …) and the low-level primitives; use `@unikit-bridge/ui/chart/primitives` if you only need the low-level primitives:

```tsx
// Declarative chart API (and primitives):
import { ChartContainer, ChartBarSeries, ChartTooltip } from "@unikit-bridge/ui/chart";

// Low-level renderer primitives only:
import { ChartSurface, ChartPath, ChartRect } from "@unikit-bridge/ui/chart/primitives";
```

You can also copy the component source via the shadcn registry (`components/unikit/chart.tsx`). Web renders standard JSX `<svg>`; native renders through `react-native-svg` (optional peer dependency — install it only when you use charts). Series colors come from the `--chart-1..5` tokens (`tokens.ts` and presets). `ChartContainer` accepts an optional `gestureDriver` to separate brush preview rendering from final range commit, separates pointer/brush feedback from series geometry, and batches 256+ opaque solid non-overlapping bars on Android into a single SVG path.

### Editor — separate entry point (engine included)

`@unikit-bridge/ui/editor` ships a full markdown WYSIWYG engine, `MarkdownEditor`, built on tiptap v3 with the same contract as `EditorToolbar` (formats, undo/redo, bridge messages):

```tsx
import { MarkdownEditor } from "@unikit-bridge/ui/editor";

<MarkdownEditor
  initialMarkdown="# Hello"
  onChange={(markdown) => save(markdown)}
/>;
```

Web mounts tiptap directly (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extensions`, `@tiptap/pm` — optional peers). Native hosts a bundled single-file tiptap HTML inside a `react-native-webview` (optional peer): ProseMirror is DOM-only, so native cannot render it in RN views directly — the WebView bridge is the supported path. `toolbar` (default `true`) renders the built-in `EditorToolbar`; set it to `false` and use `onStateChange({ ready, formats, canUndo, canRedo, chars })` plus the ref commands (`setMarkdown`, `runFormat`, `runCommand`, `synchronize`) to build your own chrome — `synchronize()` flushes pending input and resolves `Promise<boolean>` so apps can save reliably before navigating away. Long documents reuse serialized Markdown for unchanged blocks (headings, paragraphs, lists, quotes, and code blocks) while still passing the full document to `onChange`. `autoHeight` (default `false`) makes the editor report its content height (`height` messages) and size the WebView to it, with `minHeight` (default 160) as the floor; the prop can be toggled at runtime. The prose typography ships via `editor-prose.css` (auto-imported by the web renderer). This entry is npm-only — the registry distributes the toolbar skin (`editor-toolbar`), not the engine bundle. On native the renderer also handles what a WebView host has to: it re-mounts the WebView (with backoff, and again when the app returns to the foreground) after a renderer loss, a load error, or a page that never reports ready; it keeps the typing caret above the keyboard by padding the wrapper with the keyboard overlap it measures (nothing is added when your layout already avoids the keyboard); theme and preset changes at runtime swap the dark class and colors in the live document instead of reloading it; and it sets `keyboardDisplayRequiresUserAction={false}` so a programmatic focus can open the iOS keyboard (the same setting the tiptap mobile guide and 10tap use — it relies on a private API swizzle, so review it against App Store guidelines for your app; Android ignores it and still needs a user tap in the editor before the keyboard opens).

### Behaviors — composable interaction hooks

`@unikit-bridge/ui/behaviors` (npm-only, not in the registry) re-exports the interaction skeletons the components themselves use — no behavior change, same web + native contract — so you (or an agent) can compose custom overlays, menus, and drag interactions:

- **Overlay** — `ModalOverlay`, `AnchoredOverlay`, `computeOverlayPosition`, `useOverlayPlacement`: portal + backdrop + anchor positioning (12-way placement, collision flip, 8px viewport clamp).
- **Menu nav** — `useMenuNav`, `composeMenuNavKeyDown`, `useMenuItemRef`, `composeMenuItemHoverIn`, `composeMenuItemFocus`: arrow/Home/End navigation, submenu open/back, typeahead (radix `getNextMatch` port).
- **Bridge hooks** — `useDrag` (web Pointer Events / native PanResponder), `useOverlayFocus` (focus move/trap/restore), `useDismiss` (outside press + Escape), `useReposition` (scroll/resize recompute), `useScrollLock`.

### A2UI renderer — separate entry points

[A2UI](https://a2ui.org) v1.0 agent messages rendered by the same 62 components on web and React Native — no `@a2ui/react`, just the headless `@a2ui/web_core` subpaths plus our own renderer:

```tsx
import { createA2uiProcessor, createUnikitCatalog, UnikitA2uiSurface, useA2uiSurfaces } from "@unikit-bridge/ui/a2ui";

const processor = createA2uiProcessor([createUnikitCatalog()], { onAction: (a) => console.log(a.name) });
processor.process(messages);
// in React:
const [surface] = useA2uiSurfaces(processor);
return <UnikitA2uiSurface surface={surface} />;
```

- `@unikit-bridge/ui/a2ui` — processor, renderer hooks, the UniKit catalog (72 entries: 54 authored + 6 shared with the basic catalog + 12 A2UI primitives) and the Korean agent instructions.
- `@unikit-bridge/ui/a2ui/catalog-basic` — the official A2UI basic catalog redeclared locally; a deep comparison against the vendored `catalog.json` checks every nested field.
- `@unikit-bridge/ui/a2ui/optional` — `createUnikitCatalogWithExtras({ extras: ["chart", "form"] })` opts into the `Chart` (line/bars) and `Form` components; this entry pulls `react-hook-form`, the base entry does not.
- `@unikit-bridge/ui/a2ui/demo` — demo message fixtures.

Value-driven components bind `value` with `{"@path": ...}` write bindings and fire their `action` on change; function-valued props are replaced by that binding+action contract (see [`docs/roadmap-components.md`](../../docs/roadmap-components.md), «A2UI 렌더러»).

### Optional peer dependencies

- **Icons (platform)**: web → `lucide-react`, native → `lucide-react-native` (bridged through `/primitives`).
- **Native bridge adapters** → `react-strict-dom` (`0.0.55`, required on React Native)
- **Motion (native CSS Animations/Transitions)** → `react-native-reanimated` (`>=4.0.0`), plus `lightningcss` (`~1.30.1`, dev dependency for `unikit-motion-css`)
- **Form** → `react-hook-form`
- **A2UI** → `@a2ui/web_core` + `zod` (runtime peers of `/a2ui*`; `react-hook-form` only with `/a2ui/optional`)
- **Chart** → `react-native-svg`
- **Editor (web)** → `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extensions`, `@tiptap/pm`
- **Editor (native)** → `react-native-webview`
- **UI SDK integration (`/behaviors/ui-sdk*` · `/overlay-position`)** → `@ui-sdk/core` (`0.1.0-beta.6`)

Install only the peers your platform / features need.

## License

MIT
