# @unikit-bridge/ui

One typed component set that **renders React Native views on native and plain DOM on web** — the same `className` strings, the same look, no platform branches in your code.

- **Native (iOS/Android)** — components render React Native primitives styled by [uniwind](https://uniwind.dev) (Tailwind CSS v4 bindings).
- **Web (React DOM)** — the very same components render `div`/`span`/`button`/`input` styled by **standard Tailwind CSS v4**. No react-native-web, no extra styling engine: your Tailwind CSS is the engine.
- **Design tokens as a single source of truth** — light/dark themes are CSS variables generated from one `tokens.ts`; switching schemes is instant on both platforms (`UnikitThemeProvider`).
- **shadcn-style variants** — built with `class-variance-authority`; `cn()` (clsx + tailwind-merge) is exported for custom styling.

## How the bridge works

`@unikit-bridge/ui/primitives` resolves through [package export conditions](https://nodejs.org/api/packages.html#conditional-exports):

| Platform | Condition | Implementation |
|---|---|---|
| Metro (React Native) | `react-native` | RN `View`/`Text`/`Pressable`/`TextInput` + uniwind |
| webpack / Turbopack / Vite (web) | `default` | `div`/`span`/`button`/`input` + standard Tailwind CSS |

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

On native these re-export the RN implementations; `SectionList` accepts the RN subset (`sections`, `renderItem`, `renderSectionHeader`, `keyExtractor`, `List{Header,Empty,Footer}Component`, `stickySectionHeadersEnabled` — sticky via `position: sticky` on web).

### Motion values — gesture tracking off the JS thread

`createMotionValue(initial)`, `motionAdd/Subtract/Multiply/Divide`, `motionMap(value, inputRange, outputRange)` (clamped) and `useDrag({ track: { axis: "x" | "y", map? } }).offset` are platform-neutral motion values. Pass one anywhere a `View` style accepts `translateX`, `translateY`, `scale`, `scaleX`, `scaleY` or `opacity`. On native they become RN `Animated` nodes, so the position keeps following the finger while the JS thread is busy (`offset` records the touch-start coordinate natively and is reset to 0 after `onEnd`; `get()` returns the JS thread's last known value); on web the DOM style is updated through a subscription without a React re-render. Derived values are read-only; `createMotionValue(...).animateTo(target, { durationMs })` is the snap-back. A tracked view must be the touch target (RN delivers `onTouch*` only to the target) — give decorative children `pointerEvents="none"`. `Slider`, `Drawer` and the toast card use this path; `installReanimatedMotion()` keeps the Reanimated driver for everything else while such views stay on the RN core `Animated` path (Reanimated's `Animated.View` cannot attach RN `AnimatedEvent` handlers).

## Installation

```bash
bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge
```

Then add the engine side you need:

- **Native**: `bun add uniwind react-native lucide-react-native` (Tailwind v4 comes with uniwind's toolchain) — see the [uniwind setup](https://docs.uniwind.dev) (Metro `withUniwindConfig` + `global.css`).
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
  /* … full 20-token mapping — see docs/tokens.md */
}

:root { --background: 0 0% 100%; /* … */ }
.dark { --background: 240 10% 3.9%; /* … */ }
```

On web, put this in the app that compiles your Tailwind CSS (e.g. `app/globals.css` in Next.js, added to `transpilePackages: ["@unikit-bridge/ui"]`). On native, put it in the `global.css` referenced by uniwind's `cssEntryFile`.

Web overlay entry animations (`unikit-backdrop-in`, `unikit-dialog-in`, sheet/popover variants — 7 classes, 6 keyframes, `prefers-reduced-motion` guard) are distributed as a registry style item: `bunx shadcn add <registry>/r/animations.json` merges them into the same global CSS, and `dialog`, `sheet`, `popover`, `drawer` and `alert-dialog` pull it in automatically. On native, `<UnikitThemeProvider>` mounts `<PortalHost>` so overlays animate on the UI thread with RN core `Animated` enter/exit transitions by default, and calling `installReanimatedMotion()` from `@unikit-bridge/ui/motion` upgrades native overlays and `transition-*` classes to `react-native-reanimated` 4.x CSS Animations & Transitions.

## Supported versions

React `^18 \|\| ^19` · RN `>=0.81` (CI-verified: 19.3 / 0.88.1, Expo SDK 58) · uniwind `>=1.13` · Tailwind CSS v4 · lucide `^1.71`. Optional peers: react-hook-form `^7`, react-native-svg `>=15`, @tiptap/* `^3` + react-native-webview `^14`, reanimated `>=4`. Chromium is auto-verified via screenshot regression; 0.x minors may break — see [CHANGELOG.md](CHANGELOG.md). Details: [docs/install.en.md](../../docs/install.en.md).

## Usage

Wrap your app in the theme provider, then use the components — identical JSX on both platforms:

```tsx
import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui";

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

The provider holds the scheme and binds it to each engine: `Uniwind.setTheme()` on native, a `.dark` class on `<html>` on web. Prebuilt token presets (`themePresets`) and raw token access (`getThemeTokens`, `lightTokens`, `darkTokens`) are exported for advanced theming.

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

`Chart` is the one component excluded from the main barrel: the npm package exposes only its renderer through a dedicated entry, so the chart dependency tree never leaks into the main bundle (Metro safety):

```tsx
// Renderer primitives (what the npm package provides):
import { ChartSurface, ChartPath, ChartRect } from "@unikit-bridge/ui/chart";
```

The declarative component itself (`ChartContainer`, `ChartBarSeries`, `ChartTooltip`, …) is consumed via the shadcn registry copy (`components/unikit/chart.tsx`), which imports the renderer above. Web renders standard JSX `<svg>`; native renders through `react-native-svg` (optional peer dependency — install it only when you use charts). Series colors come from the `--chart-1..5` tokens (consumer-owned, shadcn chart standard).

### Editor — separate entry point (engine included)

`@unikit-bridge/ui/editor` ships a full markdown WYSIWYG engine, `MarkdownEditor`, built on tiptap v3 with the same contract as `EditorToolbar` (formats, undo/redo, bridge messages):

```tsx
import { MarkdownEditor } from "@unikit-bridge/ui/editor";

<MarkdownEditor
  initialMarkdown="# Hello"
  onChange={(markdown) => save(markdown)}
/>;
```

Web mounts tiptap directly (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extensions`, `@tiptap/pm` — optional peers). Native hosts a bundled single-file tiptap HTML inside a `react-native-webview` (optional peer): ProseMirror is DOM-only, so native cannot render it in RN views directly — the WebView bridge is the supported path. `toolbar` (default `true`) renders the built-in `EditorToolbar`; set it to `false` and use `onStateChange({ ready, formats, canUndo, canRedo, chars })` plus the ref commands (`setMarkdown`, `runFormat`, `runCommand`) to build your own chrome. `autoHeight` (default `false`) makes the editor report its content height (`height` messages) and size the WebView to it, with `minHeight` (default 160) as the floor; the prop can be toggled at runtime. The prose typography ships via `editor-prose.css` (auto-imported by the web renderer). This entry is npm-only — the registry distributes the toolbar skin (`editor-toolbar`), not the engine bundle. On native the renderer also handles what a WebView host has to: it re-mounts the WebView (with backoff, and again when the app returns to the foreground) after a renderer loss, a load error, or a page that never reports ready; it keeps the typing caret above the keyboard by padding the wrapper with the keyboard overlap it measures (nothing is added when your layout already avoids the keyboard); theme changes at runtime swap the dark class in the live document instead of reloading it; and it sets `keyboardDisplayRequiresUserAction={false}` so a programmatic focus can open the iOS keyboard (the same setting the tiptap mobile guide and 10tap use — it relies on a private API swizzle, so review it against App Store guidelines for your app; Android ignores it and still needs a user tap in the editor before the keyboard opens).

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
- `@unikit-bridge/ui/a2ui/catalog-basic` — the official A2UI basic catalog redeclared locally; a byte-parity test against the vendored `catalog.json` guards drift.
- `@unikit-bridge/ui/a2ui/optional` — `createUnikitCatalogWithExtras({ extras: ["chart", "form"] })` opts into the `Chart` (line/bars) and `Form` components; this entry pulls `react-hook-form`, the base entry does not.
- `@unikit-bridge/ui/a2ui/demo` — demo message fixtures.

Value-driven components bind `value` with `{"@path": ...}` write bindings and fire their `action` on change; function-valued props are replaced by that binding+action contract (see [`docs/roadmap-components.md`](../../docs/roadmap-components.md), «A2UI 렌더러»).

### Optional peer dependencies

- **Icons (platform)**: web → `lucide-react`, native → `lucide-react-native` (bridged through `/primitives`).
- **Motion (native CSS Animations/Transitions)** → `react-native-reanimated` (`>=4.0.0`)
- **Form** → `react-hook-form`
- **A2UI** → `@a2ui/web_core` + `zod` (runtime peers of `/a2ui*`; `react-hook-form` only with `/a2ui/optional`)
- **Chart** → `react-native-svg`
- **Editor (web)** → `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extensions`, `@tiptap/pm`
- **Editor (native)** → `react-native-webview`

Install only the peers your platform / features need.

## License

MIT
