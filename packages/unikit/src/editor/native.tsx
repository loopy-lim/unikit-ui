import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import type { ComponentProps, FunctionComponent } from "react";
import {
  AppState,
  Keyboard,
  type KeyboardEvent,
  type ViewInstance,
} from "react-native";
import WebViewDefault from "react-native-webview";
import type { WebViewMessageEvent } from "react-native-webview";
import { View } from "@unikit-bridge/ui/primitives";

import {
  EDITOR_FORMATS,
  EditorToolbar,
  type EditorCommand,
  type EditorFormat,
} from "../components/editor-toolbar";
import { editorBackground } from "./colors";
import { useUnikitTheme, type UnikitPreset } from "../theme";
import type { UnikitColorScheme } from "../theme/tokens";
import { cn } from "../lib/utils";
import { createEditorRecovery, type EditorRecovery } from "./recovery";
import { createEditorStream, type EditorStreamFromWeb, type EditorStreamToWeb } from "./stream";
import type {
  MarkdownEditorHandle,
  MarkdownEditorProps,
  MarkdownEditorState,
} from "./types";
import EDITOR_HTML from "./editor-html";

export type * from "./types";

type WebViewHandle = {
  injectJavaScript: (javaScript: string) => void;
  requestFocus?: () => void;
};
const WebView = WebViewDefault as unknown as FunctionComponent<
  ComponentProps<typeof WebViewDefault> & { ref?: Ref<WebViewHandle> }
>;

const DEFAULT_PLACEHOLDER = "여기에 마크다운으로 적어 봐";
const KEYBOARD_SETTLE_MS = 120;
const DEFAULT_MIN_AUTO_HEIGHT = 160;

const themedEditorHtml = (colorScheme: UnikitColorScheme, preset: UnikitPreset): string =>
  EDITOR_HTML.replace("<html ", `<html data-preset="${preset}"${colorScheme === "dark" ? ' class="dark"' : ""} `);

const MarkdownEditor = forwardRef<MarkdownEditorHandle, MarkdownEditorProps>(
  function MarkdownEditor(
    {
      initialMarkdown = "",
      onChange,
      onStateChange,
      placeholder = DEFAULT_PLACEHOLDER,
      toolbar = true,
      autoHeight = false,
      minHeight = DEFAULT_MIN_AUTO_HEIGHT,
      className,
    },
    ref,
  ) {
    const { colorScheme, preset, tokens } = useUnikitTheme();
    const presetRef = useRef(preset);
    presetRef.current = preset;

    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const onStateChangeRef = useRef(onStateChange);
    onStateChangeRef.current = onStateChange;

    const markdownRef = useRef(initialMarkdown);

    const placeholderRef = useRef(placeholder);
    placeholderRef.current = placeholder;

    const colorSchemeRef = useRef(colorScheme);
    colorSchemeRef.current = colorScheme;

    const webRef = useRef<WebViewHandle | null>(null);
    const shellRef = useRef<ViewInstance | null>(null);
    const recoveryRef = useRef<EditorRecovery | null>(null);
    const [stream] = useState(createEditorStream);
    const [contentHeight, setContentHeight] = useState<number | null>(null);
    const autoHeightRef = useRef(autoHeight);
    autoHeightRef.current = autoHeight;

    const stateRef = useRef<MarkdownEditorState>({
      ready: false,
      formats: [],
      canUndo: false,
      canRedo: false,
      chars: 0,
    });
    const lastEmitKeyRef = useRef<string | null>(null);

    const [ready, setReady] = useState(false);
    const [formats, setFormats] = useState<string[]>([]);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);

    const [page, setPage] = useState(() => ({
      key: 0,
      html: themedEditorHtml(colorScheme, preset),
    }));
    const pageKeyRef = useRef(page.key);
    const source = useMemo(() => ({ html: page.html }), [page.html]);

    const emitState = useCallback(() => {
      const s = stateRef.current;
      const key = [
        Number(s.ready),
        s.formats.join(","),
        Number(s.canUndo),
        Number(s.canRedo),
        s.chars,
      ].join("|");
      if (key === lastEmitKeyRef.current) return;
      lastEmitKeyRef.current = key;
      onStateChangeRef.current?.({ ...s, formats: [...s.formats] });
    }, []);

    const patchState = useCallback(
      (patch: Partial<MarkdownEditorState>) => {
        const s = stateRef.current;
        if (patch.ready !== undefined && patch.ready !== s.ready) {
          s.ready = patch.ready;
          setReady(s.ready);
        }
        if (patch.formats !== undefined) {
          const key = patch.formats.join(",");
          if (s.formats.join(",") !== key) {
            s.formats = patch.formats;
            setFormats(patch.formats);
          }
        }
        if (patch.canUndo !== undefined && patch.canUndo !== s.canUndo) {
          s.canUndo = patch.canUndo;
          setCanUndo(s.canUndo);
        }
        if (patch.canRedo !== undefined && patch.canRedo !== s.canRedo) {
          s.canRedo = patch.canRedo;
          setCanRedo(s.canRedo);
        }
        if (patch.chars !== undefined) s.chars = patch.chars;
        emitState();
      },
      [emitState],
    );

    const send = useCallback((msg: EditorStreamToWeb) => {
      webRef.current?.injectJavaScript(
        `window.__mdReceive?.(${JSON.stringify(JSON.stringify(msg))}); true;`,
      );
    }, []);

    const onMessage = useCallback(
      (event: WebViewMessageEvent) => {
        const recovery = recoveryRef.current;
        if (!recovery) return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.nativeEvent.data);
        } catch {
          return;
        }
        if (!parsed || typeof parsed !== "object") return;
        const msg = parsed as Partial<EditorStreamFromWeb>;

        if (msg.type === "ready") {
          if (!webRef.current || !recovery.onPageReady(page.key)) return;
          stream.pageReady();
          send({
            type: "init",
            markdown: markdownRef.current,
            dark: colorSchemeRef.current === "dark",
            preset: presetRef.current,
            placeholder: placeholderRef.current,
            autoHeight: autoHeightRef.current,
          });
          patchState({ ready: true });
          return;
        }
        if (!recovery.isPageReady(page.key)) return;
        if (msg.type === "synchronized") {
          stream.acknowledge(page.key, msg.requestId, msg.ok);
          return;
        }
        if (msg.type === "height") {
          const height = msg.height;
          if (typeof height === "number" && Number.isFinite(height) && height >= 0) {
            setContentHeight((prev) => (prev !== null && Math.abs(prev - height) < 1 ? prev : height));
          }
          return;
        }
        if (msg.type !== "change" && msg.type !== "state") return;
        const chars =
          typeof msg.chars === "number" && Number.isInteger(msg.chars) && msg.chars >= 0
            ? msg.chars
            : undefined;
        if (msg.type === "change") {
          if (typeof msg.markdown !== "string" || chars === undefined) return;
          markdownRef.current = msg.markdown;
          onChangeRef.current?.(msg.markdown);
          patchState({ chars });
          return;
        }
        if (msg.type === "state") {
          if (!Array.isArray(msg.formats) || !msg.formats.every((f) => typeof f === "string")) {
            return;
          }

          const knownFormats = msg.formats.filter((f): f is EditorFormat =>
            (EDITOR_FORMATS as readonly string[]).includes(f),
          );

          patchState({
            formats: knownFormats,
            ...(typeof msg.canUndo === "boolean" ? { canUndo: msg.canUndo } : {}),
            ...(typeof msg.canRedo === "boolean" ? { canRedo: msg.canRedo } : {}),
            chars,
          });
        }
      },
      [page.key, patchState, send, stream],
    );

    const replacePage = useCallback(
      (key: number) => {
        stream.cancel();
        pageKeyRef.current = key;
        patchState({ ready: false, formats: [], canUndo: false, canRedo: false });
        setPage({ key, html: themedEditorHtml(colorSchemeRef.current, presetRef.current) });
      },
      [patchState, stream],
    );

    useLayoutEffect(() => {
      const key = pageKeyRef.current;
      const appState = AppState.currentState;
      const recovery = createEditorRecovery(replacePage, {
        initialPageKey: key,
        initiallyActive: appState !== "background" && appState !== "inactive",
      });
      if (stateRef.current.ready) recovery.onPageReady(key);
      recoveryRef.current = recovery;
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") recovery.onAppActive();
        else {
          recovery.onAppInactive();
          stream.cancel();
        }
      });
      return () => {
        subscription.remove();
        stream.cancel();
        recovery.dispose();
        if (recoveryRef.current === recovery) recoveryRef.current = null;
      };
    }, [replacePage, stream]);

    const handleRendererLost = useCallback(() => {
      if (recoveryRef.current?.onPageLost(page.key)) {
        stream.cancel();
        patchState({ ready: false, formats: [], canUndo: false, canRedo: false });
      }
    }, [page.key, patchState, stream]);

    const handleLoadError = useCallback<
      NonNullable<ComponentProps<typeof WebViewDefault>["onError"]>
    >((event) => {
      event.preventDefault();
      handleRendererLost();
    }, [handleRendererLost]);

    useEffect(() => {
      if (stateRef.current.ready) {
        send({ type: "theme", dark: colorScheme === "dark", preset });
      }
    }, [colorScheme, preset, send]);

    useEffect(() => {
      if (stateRef.current.ready) {
        send({ type: "placeholder", placeholder: placeholderRef.current });
      }
    }, [placeholder, send]);

    useEffect(() => {
      if (stateRef.current.ready) {
        send({ type: "autoHeight", autoHeight });
      }
    }, [autoHeight, send]);

    const runFormat = useCallback(
      (format: EditorFormat) => {
        if (!stateRef.current.ready) return;
        send({ type: "format", format });
      },
      [send],
    );

    const runCommand = useCallback(
      (command: EditorCommand) => {
        if (!stateRef.current.ready) return;
        send({ type: "command", command });
      },
      [send],
    );

    const setMarkdown = useCallback(
      (markdown: string) => {
        markdownRef.current = markdown;
        if (stateRef.current.ready) {
          send({ type: "set", markdown });
        }
      },
      [send],
    );

    const synchronize = useCallback(() => {
      const key = pageKeyRef.current;
      const readyKey = webRef.current && recoveryRef.current?.isPageReady(key) ? key : undefined;
      return stream.synchronize(readyKey, send);
    }, [send, stream]);

    useImperativeHandle(
      ref,
      () => ({ setMarkdown, runFormat, runCommand, synchronize }),
      [setMarkdown, runFormat, runCommand, synchronize],
    );

    const keyboardTopRef = useRef<number | null>(null);
    const coverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [keyboardPad, setKeyboardPad] = useState(0);

    const syncKeyboardCover = useCallback(() => {
      coverTimerRef.current = null;
      const keyboardTop = keyboardTopRef.current;
      const shell = shellRef.current;
      if (keyboardTop === null || shell === null) {
        setKeyboardPad(0);
        return;
      }
      shell.measureInWindow((_x, y, _width, height) => {
        if (keyboardTopRef.current !== keyboardTop) return;
        setKeyboardPad(Math.max(0, Math.round(y + height - keyboardTop)));
      });
    }, []);

    const scheduleKeyboardCoverSync = useCallback(() => {
      if (coverTimerRef.current !== null) clearTimeout(coverTimerRef.current);
      coverTimerRef.current = setTimeout(syncKeyboardCover, KEYBOARD_SETTLE_MS);
    }, [syncKeyboardCover]);

    useEffect(() => {
      const updateKeyboardTop = (top: number | undefined) => {
        keyboardTopRef.current =
          typeof top === "number" && Number.isFinite(top) && top > 0 ? top : null;
        scheduleKeyboardCoverSync();
      };
      const onKeyboardShow = (event: KeyboardEvent) => {
        updateKeyboardTop(event.endCoordinates.screenY);
      };
      const onKeyboardHide = () => updateKeyboardTop(undefined);
      const subscriptions = [
        Keyboard.addListener("keyboardWillShow", onKeyboardShow),
        Keyboard.addListener("keyboardDidShow", onKeyboardShow),
        Keyboard.addListener("keyboardWillHide", onKeyboardHide),
        Keyboard.addListener("keyboardDidHide", onKeyboardHide),
      ];
      updateKeyboardTop(Keyboard.metrics()?.screenY);
      return () => {
        subscriptions.forEach((subscription) => subscription.remove());
        keyboardTopRef.current = null;
        if (coverTimerRef.current !== null) clearTimeout(coverTimerRef.current);
        coverTimerRef.current = null;
      };
    }, [scheduleKeyboardCoverSync]);

    const backgroundColor = editorBackground(tokens);
    const safeMinHeight =
      Number.isFinite(minHeight) && minHeight >= 0 ? minHeight : DEFAULT_MIN_AUTO_HEIGHT;

    return (
      <View
        ref={shellRef}
        onLayout={scheduleKeyboardCoverSync}
        className={cn("flex flex-col", className)}
        style={keyboardPad > 0 ? { paddingBottom: keyboardPad } : undefined}
      >
        {toolbar ? (
          <EditorToolbar
            formats={formats}
            canUndo={canUndo}
            canRedo={canRedo}
            disabled={!ready}
            onFormat={runFormat}
            onCommand={runCommand}
          />
        ) : null}
        <WebView
          key={page.key}
          ref={webRef}
          source={source}
          onMessage={onMessage}
          onError={handleLoadError}
          onContentProcessDidTerminate={handleRendererLost}
          onRenderProcessGone={handleRendererLost}
          keyboardDisplayRequiresUserAction={false}
          className={autoHeight ? undefined : "flex-1"}
          style={
            autoHeight
              ? {
                  flex: 0,
                  height: Math.max(safeMinHeight, contentHeight ?? safeMinHeight),
                  backgroundColor,
                }
              : { flex: 1, backgroundColor }
          }
          originWhitelist={["about:blank"]}
          dataDetectorTypes={["none"]}
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          javaScriptCanOpenWindowsAutomatically={false}
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(req) => req.url === "about:blank"}
        />
      </View>
    );
  },
);
MarkdownEditor.displayName = "MarkdownEditor";

export { MarkdownEditor };
