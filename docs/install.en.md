# Add UniKit UI to your project

[Docs index (ko)](README.md) · [한국어](install.md) · **English** · [Components (ko)](components.md) · [Parity (ko)](parity.md) · [Web docs](https://ui.ll3.kr/docs)

Two options: **Option 1 (npm)** is simplest; **Option 2 (source copy)** brings component source into your app like shadcn/ui. Design tokens work the same either way.

Props and variants: [components.md](components.md) (Korean). npm package overview: [packages/unikit/README.md](../packages/unikit/README.md).

## Supported versions

- **Declared (peerDependencies)** — React `^19` · RN `>=0.81` · uniwind `>=1.13` · lucide `^1.71`; optional — react-strict-dom `0.0.55` (native bridge) · react-hook-form `^7` · react-native-svg `>=15` · @tiptap/* `^3` · react-native-webview `^14` · reanimated `>=4` (falls back to RN Animated) · @ui-sdk/core `0.1.0-beta.6`
- **CI-verified combo** — React 19.3 · RN 0.88.1 (Expo SDK 58 · Hermes · Android emulator E2E + iOS Simulator) · Tailwind v4 · Chromium screenshot regression over 63 component pages (Safari/Firefox manual; real devices via the [Expo Go guide](expo-go.md), Korean)
- **0.x note** — minor updates may break compatibility: [CHANGELOG](../packages/unikit/CHANGELOG.md)

## Option 1 — install from npm

```bash
bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge
```

Use `@unikit-bridge/ui/core` without `react-hook-form`. For form bindings install `react-hook-form` and import from `@unikit-bridge/ui/form`. The root entry still loads both for compatibility.

Add the Lucide peer for your platform (the bridge wraps it; your component imports stay on primitives):

```bash
# web
bun add lucide-react
# native (Expo, etc.)
bun add lucide-react-native
```

Then wire the styling engine:

- **Web (Next.js, etc.)** — Tailwind CSS v4 is enough (create-next-app default). Add to global CSS (e.g. `app/globals.css`):

  ```css
  @custom-variant dark (&:where(.dark, .dark *));
  @custom-variant web (&:where(:root, :root *));   /* enable UniKit UI web: classes */
  @source '../node_modules/@unikit-bridge/ui/src'; /* scan package class strings */
  ```

  Token values (25 in `:root` / `.dark`: 19 semantic + 5 chart + radius) come from the same **theme** registry add as option 2. On Next.js also set `transpilePackages` (option 2 step 3a).

  The package ships precompiled React Strict DOM primitives. Your app keeps compiling `className` with Tailwind and needs no StyleX or Babel plugin setup.

- **Native (Expo)** — `bun add uniwind react-native react-strict-dom@0.0.55`, then configure Metro (`withUniwindConfig`) and global CSS (`cssEntryFile`). `View` and `Text` render React Native hosts directly. `Pressable`, `TextInput`, and `Image` use React Strict DOM adapters. uniwind resolves `className` in both cases. See `apps/expo/metro.config.js` and `apps/expo/global.css` in this repo.

Example:

```tsx
"use client";

import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui/core";

export default function Home() {
  return (
    <UnikitThemeProvider defaultColorScheme="light">
      <Card>
        <CardContent className="gap-2">
          <Button variant="default">Default</Button>
          <Button variant="outline" size="sm">Outline</Button>
        </CardContent>
      </Card>
    </UnikitThemeProvider>
  );
}
```

**Runtime color presets** — pass `defaultPreset="blue"` to `UnikitThemeProvider` or call `useUnikitTheme().setPreset("emerald")` from any screen. Both web and React Native support `zinc` (default), `blue`, `emerald`, and `amber`, propagating to Expo icons, charts, and the native editor. Returning to `zinc` restores the app's base CSS.

> **Publish note** — npm `@unikit-bridge/ui` 0.7.0 (2026-12-08) ships all 62 components (including declarative `@unikit-bridge/ui/chart` and primitives), runtime color presets, the React Strict DOM 0.0.55 bridge (requires React 19), `@unikit-bridge/ui/motion` + `unikit-motion-css`, `@unikit-bridge/ui/editor` (with `synchronize()` and unchanged-block Markdown reuse), `@unikit-bridge/ui/behaviors`, and the UI SDK sub-entry points below. Use option 2 (registry copy) when you want to own the component source — the editor entry point is npm-only, since its engine HTML bundle is a build artifact.

**npm-only sub-entry points (UI SDK integration)** — six additional entry points exist outside the barrel and the registry (Vercel UI SDK `@ui-sdk/core` integration — see [docs/ui-sdk-catalog.md](ui-sdk-catalog.md) and docs/sdd/100).

- `@unikit-bridge/ui/behaviors/ui-sdk` — selective re-export of the helpers that work without a DOM (typeahead, text matching, tree data engine) plus `toSdkKeyEvent`, which adapts bridge key events to the ui-sdk event shape.
- `@unikit-bridge/ui/behaviors/ui-sdk-dom` — the adapter that fills the DOM surface `position()` (the popup placement engine) requires from RN measurements (`FakeElement`, `installDomStubs`, …). Native-only (imports react-native). Note: `installDomStubs` patches `document`, `MutationObserver`, and `getComputedStyle` on the process global (`globalThis`) as a side effect — keep it to experimental/spike usage.
- `@unikit-bridge/ui/behaviors/ui-sdk-renderer` — part renderer core (`useSdkPrimitive`, `useSdkPart`, `useSdkSnapshot`) that drives `@ui-sdk/core` primitive factories on RN views. Bound slots attach automatically under virtual `body` (`setSdkElementFormMode` and `setSdkElementAgentMode` were removed in 0.7.0).
- `@unikit-bridge/ui/behaviors/ui-sdk-agent` — agent bridge (`createSdkAgent`, `installSdkAgentDom`) running `@ui-sdk/core`'s `createAgent` / `agentTools` on a minimal virtual DOM.
- `@unikit-bridge/ui/behaviors/ui-sdk-catalog` — single-source catalog metadata for all 53 `@ui-sdk/core` primitives (kernel families, UniKit 62-component mapping, RN verification evidence).
- `@unikit-bridge/ui/overlay-position` — `installUiSdkOverlayPosition()`, which switches anchored overlay placement (popover, dropdown, tooltip, select, …) to the ui-sdk `position()` engine across web and native.

`@ui-sdk/core` is an optional peer (peerDependenciesMeta), so consumers who never import these entry points need nothing extra; to use them, also `bun add @ui-sdk/core@0.1.0-beta.6`.

**Optional: author native motion in CSS.** With Reanimated 4 configured and `lightningcss@~1.30.1` installed as a dev dependency, run `unikit-motion-css` to precompile motion CSS and register the generated sheet via `installReanimatedMotion(sheet)`. Adding `.motion-*` classes to `View` plays original CSS on web and Reanimated 4 on native. See [packages/unikit/docs/motion-css.md](../packages/unikit/docs/motion-css.md).

## Option 2 — copy sources with shadcn CLI

Public registry base: <https://ui.ll3.kr/r/> (catalog: [registry.json](https://ui.ll3.kr/r/registry.json)). While hacking UniKit UI itself, swap in `http://localhost:3000/r/`.

What you get: one component file (`components/unikit/<name>.tsx`) plus auto-installed deps. Deps stay minimal — shared `@unikit-bridge/ui`, plus only what that component imports (cva · clsx · tailwind-merge · tailwindcss). `form` optionally peers `react-hook-form`; `chart` peers `react-native-svg`. Copied `cn` imports resolve to `@/lib/utils`; bridge primitives resolve to `@unikit-bridge/ui/primitives`.

### Step 1 — scaffold a Next.js app

```bash
bunx create-next-app@latest my-unikit-app --ts --tailwind --app --import-alias "@/*" --use-bun --yes --disable-git
cd my-unikit-app
bunx shadcn@latest init -b base -p nova -y
```

> shadcn CLI 4.23 needs both `-b base` and `-p nova` to skip interactive prompts.

> Keep the Tailwind v4 setup from create-next-app — no downgrade or extra config file.

### Step 2 — pull components from the UniKit UI registry

In the consumer project:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/button.json -y
```

Or several at once:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/button.json https://ui.ll3.kr/r/card.json https://ui.ll3.kr/r/checkbox.json https://ui.ll3.kr/r/tabs.json https://ui.ll3.kr/r/avatar.json -y
```

71 registry items (UI 62 + lib 3 (utils · overlay · menu-nav) + theme 4 + style 2 (animations · editor-prose)): <https://ui.ll3.kr/r/registry.json>. Sources land under `components/unikit/`.

> **Local registry** — while editing UniKit UI, run `cd apps/web && bun x next dev -p 3000` and use `http://localhost:3000/r/...` instead.

> **shadcn CLI 4.23 notes**
> - `lib/utils.ts` may be skipped as “already exists” — init’s `cn` is fine for UniKit UI.
> - Leading source comments are stripped on copy — no functional impact.
> - Overlay/menu components (dialog, popover, select, dropdown-menu, …) depend on the `overlay` / `menu-nav` libs — `add` copies them into `lib/` automatically.

### Step 3 — required consumer settings

Copy alone will not build. Copied UI uses `@unikit-bridge/ui`’s bridge — add these three. **Skipping this is the most common build failure.**

**(a) Transpile the package** — `@unikit-bridge/ui` ships TypeScript source:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@unikit-bridge/ui"],
};

export default nextConfig;
```

(No react-native alias needed on web — the bridge renders DOM.)

**(b) Global CSS**

```css
@custom-variant dark (&:where(.dark, .dark *));  /* skip if shadcn init already added */
@custom-variant web (&:where(:root, :root *));
@source '../node_modules/@unikit-bridge/ui/src';
```

**(c) Install tokens**

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/theme.json -y
```

That injects 25 UniKit UI tokens (19 semantic + 5 chart + radius) into `:root` / `.dark`. Details: [packages/unikit/docs/tokens.md](../packages/unikit/docs/tokens.md).

Web overlay entry animations (optional; pulled in by dialog/sheet/popover/drawer/alert-dialog):

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/animations.json -y
```

**Theme presets**

| Theme | Feel | Install |
|---|---|---|
| `theme` (default zinc) | Neutral | `bunx shadcn@latest add https://ui.ll3.kr/r/theme.json -y` |
| `theme-blue` | Blue primary + slate | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-blue.json -y` |
| `theme-emerald` | Green primary + zinc | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-emerald.json -y` |
| `theme-amber` | Amber primary + stone | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-amber.json -y` |

Re-adding a preset **replaces** the 25 values in place (verified). Re-running the same preset is idempotent when unchanged.

### Step 4 — use it

```tsx
// app/page.tsx
"use client";

import { Button } from "@/components/unikit/button";
import { Badge } from "@/components/unikit/badge";

export default function Home() {
  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <Button variant="default" size="default">Default</Button>
      <Button variant="outline" size="sm" className="mt-4">Outline</Button>
      <Badge variant="secondary" className="mt-4">Badge</Badge>
    </main>
  );
}
```

```bash
bun x tsc --noEmit
bun run build
```

Pages need `"use client"` when they use stateful client components.

## Next steps

- Browse component props, variants, and accessibility notes in [components.md](components.md) (Korean) or the [interactive catalog](https://ui.ll3.kr/components).
- Check shadcn `new-york-v4` differences and verification coverage in [parity.md](parity.md) (Korean).
- See the task-based documentation entry in [docs/README.md](README.md) (Korean).

### UniKit family · UniKit Engine

If you are looking for a non-WebView macOS/Linux desktop runtime for existing bare React Native apps, see **UniKit Engine** ([overview](https://unikit.ll3.kr/engine) · [docs](https://unikit.ll3.kr/docs?topic=engine)) — an independent product in the UniKit family. This guide does not claim or guarantee UniKit UI compatibility with UniKit Engine.
