import { useCallback, useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { AppState, Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EditorToolbar,
  toast,
} from "@unikit-bridge/ui";
import type {
  EditorCommand,
  EditorFormat,
} from "@unikit-bridge/ui";
import {
  MarkdownEditor,
  type MarkdownEditorHandle,
  type MarkdownEditorState,
} from "@unikit-bridge/ui/editor";
import {
  ChevronLeftIcon,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "@unikit-bridge/ui/primitives";

import {
  docExists,
  docNameFromTitle,
  isValidDocName,
  nextDocName,
  readDoc,
  renameDoc,
  sanitizeDocTitle,
  writeDoc,
} from "../lib/storage";

const SAVE_DEBOUNCE_MS = 500;
const NEW_DOC_DEFAULT_TITLE = "새 문서";

const isInactive = (state: typeof AppState.currentState) =>
  state === "inactive" || state === "background";

export default function EditorScreen() {
  const params = useLocalSearchParams<{ file?: string }>();
  // 엣지투엣지 창 — 상단·하단 여백은 상태 표시줄·제스처 바 실측 insets로 잡는다.
  const insets = useSafeAreaInsets();

  // 마운트 시 한 번만 정한다 — 이후 route params 변화와 무관하게 편집을 이어간다.
  // file 파라미터는 딥링크 등 외부 입력이라 문서 이름 규칙을 통과할 때만 믿는다.
  const initialFile =
    typeof params.file === "string" && isValidDocName(params.file) ? params.file : null;
  const initialTitle = initialFile ? initialFile.replace(/\.md$/, "") : NEW_DOC_DEFAULT_TITLE;
  const [initialRef] = useState(() => ({
    current: {
      markdown: initialFile ? (readDoc(initialFile) ?? "") : "",
      file: initialFile,
    },
  }));
  const fileNameRef = useRef<string | null>(initialRef.current.file);
  const contentRef = useRef(initialRef.current.markdown);
  const dirtyRef = useRef(false);
  const titleRef = useRef(initialTitle);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 에디터 엔진은 패키지 진입점(@unikit-bridge/ui/editor)이 소유한다(사이클 95) —
  // 앱은 저장·제목 편집만 담당하고, 서식 실행은 ref 명령으로, 상태는 onStateChange로.
  const editorRef = useRef<MarkdownEditorHandle | null>(null);

  const [editorReady, setEditorReady] = useState(false);
  const [formats, setFormats] = useState<string[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "pending">("saved");
  const [title, setTitle] = useState(initialTitle);
  const [androidKeyboardOpen, setAndroidKeyboardOpen] = useState(false);
  const [leaveApproved, setLeaveApproved] = useState(false);
  const leavePending = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const showSub = Keyboard.addListener("keyboardDidShow", () => setAndroidKeyboardOpen(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => setAndroidKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const commitExistingRename = useCallback((): boolean => {
    const currentFile = fileNameRef.current;
    if (!currentFile) return true;
    const currentStem = currentFile.replace(/\.md$/, "");
    const sanitized = sanitizeDocTitle(titleRef.current);
    if (sanitized === currentStem) {
      if (titleRef.current !== currentStem) {
        titleRef.current = currentStem;
        setTitle(currentStem);
      }
      return true;
    }
    try {
      const renamed = renameDoc(currentFile, titleRef.current);
      fileNameRef.current = renamed.name;
      titleRef.current = renamed.title;
      setTitle(renamed.title);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message);
      titleRef.current = currentStem;
      setTitle(currentStem);
      return false;
    }
  }, []);

  const flushSave = useCallback((): boolean => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const markdown = contentRef.current;
    if (!fileNameRef.current) {
      if (!markdown.trim()) {
        dirtyRef.current = false;
        setSaveState("saved");
        return true;
      }
      try {
        const custom =
          sanitizeDocTitle(titleRef.current) !== NEW_DOC_DEFAULT_TITLE
            ? docNameFromTitle(titleRef.current)
            : null;
        const nameTaken = custom !== null && docExists(custom);
        if (nameTaken) toast.error("같은 이름의 문서가 이미 있어 새 이름으로 저장했어.");
        const name = custom && !nameTaken ? custom : nextDocName();
        writeDoc(name, markdown);
        fileNameRef.current = name;
        titleRef.current = name.replace(/\.md$/, "");
        setTitle(titleRef.current);
        dirtyRef.current = false;
        initialRef.current = { markdown, file: name };
        setSaveState("saved");
        return true;
      } catch (err) {
        toast.error(`저장에 실패했어: ${String(err)}`);
        return false;
      }
    }

    // 기존 문서는 이름 변경을 시도하기 전에 본문 변경부터 먼저 저장해
    // 제목 충돌이나 빈 제목 상태로 뒤로 갈 때 본문이 유실되지 않게 한다.
    if (dirtyRef.current || markdown !== initialRef.current.markdown) {
      try {
        writeDoc(fileNameRef.current, markdown);
        dirtyRef.current = false;
        initialRef.current = { markdown, file: fileNameRef.current };
      } catch (err) {
        toast.error(`저장에 실패했어: ${String(err)}`);
        return false;
      }
    }

    if (!commitExistingRename()) {
      setSaveState("saved");
      return false;
    }

    initialRef.current = { markdown, file: fileNameRef.current };
    setSaveState("saved");
    return true;
  }, [commitExistingRename]);

  const scheduleSave = useCallback(() => {
    // 이미 pending이면 같은 값 재set — React가 재렌더를 건너뛴다(키 입력마다
    // 리렌더가 쌓이던 이전 동작 개선, 사이클 94).
    setSaveState((prev) => (prev === "pending" ? prev : "pending"));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushSave, SAVE_DEBOUNCE_MS);
  }, [flushSave]);

  // onStateChange는 글자수(chars)까지 포함해 키 입력마다 온다 — 앱이 안 쓰는 필드의
  // setStates가 같은 값으로 bail하므로 리렌더는 일어나지 않는다(사이클 94 계약).
  const handleStateChange = useCallback((state: MarkdownEditorState) => {
    const key = state.formats.join(",");
    setFormats((prev) => (prev.join(",") === key ? prev : state.formats));
    setCanUndo((prev) => (prev === state.canUndo ? prev : state.canUndo));
    setCanRedo((prev) => (prev === state.canRedo ? prev : state.canRedo));
    setEditorReady((prev) => (prev === state.ready ? prev : state.ready));
  }, []);

  const handleChange = useCallback(
    (markdown: string) => {
      contentRef.current = markdown;
      dirtyRef.current = true;
      if (isInactive(AppState.currentState)) {
        if (!flushSave()) setSaveState("pending");
      } else {
        scheduleSave();
      }
    },
    [flushSave, scheduleSave],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (isInactive(state) && dirtyRef.current) flushSave();
      else if (state === "active" && dirtyRef.current) scheduleSave();
    });
    return () => subscription.remove();
  }, [flushSave, scheduleSave]);

  useEffect(() => {
    return () => {
      const hadTimer = saveTimer.current !== null;
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      const hasPendingRename =
        fileNameRef.current !== null &&
        sanitizeDocTitle(titleRef.current) !== fileNameRef.current.replace(/\.md$/, "");
      if (dirtyRef.current || hadTimer || hasPendingRename) {
        try {
          flushSave();
        } catch {
          // 저장 실패는 flushSave 내 toast가 알린다.
        }
      }
    };
  }, [flushSave]);

  const runFormat = useCallback(
    (format: EditorFormat) => {
      editorRef.current?.runFormat(format);
    },
    [],
  );

  const runCommand = useCallback(
    (command: EditorCommand) => {
      editorRef.current?.runCommand(command);
    },
    [],
  );

  const handleTitleChange = useCallback((next: string) => {
    titleRef.current = next;
    setTitle(next);
  }, []);

  const handleTitleBlur = useCallback(() => {
    if (fileNameRef.current) {
      commitExistingRename();
    } else if (!titleRef.current.trim()) {
      titleRef.current = NEW_DOC_DEFAULT_TITLE;
      setTitle(NEW_DOC_DEFAULT_TITLE);
    }
  }, [commitExistingRename]);

  usePreventRemove(!leaveApproved, async ({ repeat }) => {
    if (leavePending.current) return;
    leavePending.current = true;
    let replayed = false;
    try {
      const editor = editorRef.current;
      const synchronized = await editor?.synchronize?.();
      if (!editor || editorRef.current !== editor || isInactive(AppState.currentState)) return;
      if (!synchronized) {
        toast.error("편집 내용을 확인하지 못했어. 입력을 마친 뒤 다시 시도해 줘.");
        return;
      }
      if (!flushSave()) return;
      setLeaveApproved(true);
      repeat();
      replayed = true;
    } catch (err) {
      toast.error(`편집 화면을 나갈 수 없어: ${String(err)}`);
    } finally {
      if (!replayed) leavePending.current = false;
    }
  });

  useEffect(() => {
    if (!leaveApproved) return;
    leavePending.current = false;
    setLeaveApproved(false);
  }, [leaveApproved]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
      style={{ paddingBottom: androidKeyboardOpen ? 0 : insets.bottom }}
    >
      <View
        className="flex-row items-center gap-2 border-b border-border px-2 pb-2"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => router.back()}
          aria-label="문서 목록으로"
          className="rounded-md px-2 py-1 active:bg-accent"
        >
          <ChevronLeftIcon size={24} className="text-foreground" />
        </Pressable>
        <TextInput
          value={title}
          onChangeText={handleTitleChange}
          onBlur={handleTitleBlur}
          placeholder="문서 제목"
          accessibilityLabel="문서 제목"
          className="flex-1 px-1 py-1 text-base font-medium text-foreground"
        />
        <Text className="px-2 text-xs text-muted-foreground">
          {saveState === "pending" ? "저장 중…" : "저장됨"}
        </Text>
      </View>

      <View className="border-b border-border px-3 py-1">
        <EditorToolbar
          formats={formats}
          canUndo={canUndo}
          canRedo={canRedo}
          disabled={!editorReady}
          onFormat={runFormat}
          onCommand={runCommand}
        />
      </View>

      <MarkdownEditor
        ref={editorRef}
        className="flex-1"
        initialMarkdown={initialRef.current.markdown}
        toolbar={false}
        onChange={handleChange}
        onStateChange={handleStateChange}
      />
    </KeyboardAvoidingView>
  );
}
