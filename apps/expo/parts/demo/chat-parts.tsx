import {
  ArrowUp,
  ChevronLeft,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react-native";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentTitle,
  Avatar,
  AvatarFallback,
  Badge,
  Bubble,
  BubbleContent,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Slider,
  Spinner,
  Switch,
  Textarea,
} from "@unikit-bridge/ui";
import { Pressable, Text, View } from "@unikit-bridge/ui/primitives";
import { ScrollView } from "react-native";

import {
  DEMO_MODELS,
  DEMO_SUGGESTIONS,
  type DemoModel,
} from "../../components/demo/script";
import { useIconColors } from "../../lib/token-colors";

export type Phase = "thinking" | "streaming" | "done";

export type PendingFile = {
  uid: string;
  name: string;
  kind: "image" | "file";
  size: string;
  state: "uploading" | "done";
};

export type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  phase?: Phase;
  text: string;
  /** 사용자 메시지 전송 시각(전송 시점에 고정 — 렌더마다 다시 계산하지 않는다) */
  sentAt?: string;
  attachments?: PendingFile[];
};

export const CLOCK = () =>
  new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

export type ChatIconColors = ReturnType<typeof useIconColors>;

export function ChatHeader({
  onBack,
  model,
  onModelChange,
  onNewChat,
  onOpenSettings,
  icons,
}: {
  onBack: () => void;
  model: DemoModel;
  onModelChange: (model: DemoModel) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  icons: ChatIconColors;
}) {
  return (
          <>
          {/** 헤더 — 뒤로 · 제목 · 모델 선택 · ⋯ 오버플로우(새 대화·설정) */}
          <View className="flex-row items-center gap-1 border-b border-border px-2 py-2">
            <Button
              variant="ghost"
              size="icon-sm"
              accessibilityLabel="데모 홈으로"
              onPress={onBack}
            >
              <ChevronLeft size={20} color={icons.fg} />
            </Button>
            <Avatar className="size-8">
              <AvatarFallback>무</AvatarFallback>
            </Avatar>
            <Text
              className="min-w-0 flex-1 px-1 font-sans text-sm font-semibold text-foreground"
              numberOfLines={1}
            >
              UniKit UI 도우미
            </Text>
            <Select
              value={model.id}
              onValueChange={(id) => {
                const next = DEMO_MODELS.find((m) => m.id === id);
                if (next) onModelChange(next);
              }}
            >
              <SelectTrigger className="h-9 w-24">
                <SelectValue placeholder="모델" />
              </SelectTrigger>
              <SelectContent>
                {DEMO_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/** ⋯ 오버플로우 — 아이콘 버튼 2개를 메뉴로 묶어 헤더 밀도를 줄인다 */}
            <DropdownMenu>
              <DropdownMenuTrigger
                accessibilityLabel="더 보기"
                className="flex h-9 w-9 items-center justify-center rounded-md active:bg-accent"
              >
                <MoreHorizontal size={20} color={icons.fg} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={onNewChat}
                  accessibilityLabel="새 대화 시작"
                  className="gap-2"
                >
                  <Plus size={16} color={icons.muted} /> 새 대화
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={onOpenSettings}
                  accessibilityLabel="어시스턴트 설정"
                  className="gap-2"
                >
                  <SlidersHorizontal size={16} color={icons.muted} /> 설정
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </View>
          </>
  );
}

export function ChatBody({
  messages,
  model,
  busy,
  onSuggestion,
  onShare,
  onRetry,
  icons,
}: {
  messages: ChatMessage[];
  model: DemoModel;
  busy: boolean;
  onSuggestion: (prompt: string) => void;
  onShare: (text: string) => void;
  onRetry: () => void;
  icons: ChatIconColors;
}) {
  return (
          <>
          {/** 본문 — 대화가 없으면 추천 질문, 있으면 스트리밍 목록 */}
          {messages.length === 0 ? (
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}
              keyboardShouldPersistTaps="handled"
            >
              <Empty className="w-full max-w-sm px-4 py-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Sparkles size={20} color={icons.muted} />
                  </EmptyMedia>
                  <EmptyTitle>무엇이 궁금하세요?</EmptyTitle>
                  <EmptyDescription>
                    UniKit UI에 대해 물어보세요. 답변은 미리 쓴 대본을 흘려 보내요.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent className="w-full gap-2">
                  {DEMO_SUGGESTIONS.map((s) => (
                    // Button은 children을 내부 Text로 감싸 한 줄로 흐르므로, 제목·설명
                    // 두 줄 버튼은 Pressable에 직접 쌓아 만든다(웹 사본과 같은 구성).
                    <Pressable
                      key={s.title}
                      accessibilityLabel={s.title}
                      onPress={() => onSuggestion(s.prompt)}
                      className="flex w-full flex-col items-start gap-0.5 rounded-md border border-border bg-background px-4 py-3 active:opacity-70"
                    >
                      <Text className="font-sans text-sm font-medium text-foreground">
                        {s.title}
                      </Text>
                      <Text className="font-sans text-xs text-muted-foreground">
                        {s.description}
                      </Text>
                    </Pressable>
                  ))}
                </EmptyContent>
              </Empty>
            </ScrollView>
          ) : (
            <MessageScrollerProvider>
              <MessageScroller className="w-full flex-1">
                <MessageScrollerViewport>
                  <MessageScrollerContent className="w-full px-4 py-6">
                    {messages.map((m) => (
                      <MessageScrollerItem key={m.id}>
                        <Message align={m.role === "user" ? "end" : "start"}>
                          {m.role === "assistant" ? (
                            <MessageAvatar>
                              <Avatar>
                                <AvatarFallback>무</AvatarFallback>
                              </Avatar>
                            </MessageAvatar>
                          ) : null}
                          <MessageContent>
                            {m.attachments && m.attachments.length > 0 ? (
                              <AttachmentGroup className="mb-2 max-w-full">
                                {m.attachments.map((f) => (
                                  <Attachment
                                    key={f.uid}
                                    size="sm"
                                    state="done"
                                    className="max-w-56"
                                  >
                                    <AttachmentContent>
                                      <AttachmentTitle>
                                        {f.kind === "image" ? "▣ " : "▤ "}
                                        {f.name}
                                      </AttachmentTitle>
                                      <AttachmentDescription>
                                        {f.size}
                                      </AttachmentDescription>
                                    </AttachmentContent>
                                  </Attachment>
                                ))}
                              </AttachmentGroup>
                            ) : null}
                            <Bubble
                              variant={m.role === "user" ? "default" : "outline"}
                            >
                              <BubbleContent>
                                {m.phase === "thinking" ? (
                                  <View className="flex-row items-center gap-2">
                                    <Spinner className="size-4" />
                                    <Text className="font-sans text-sm text-muted-foreground">
                                      생각 중…
                                    </Text>
                                  </View>
                                ) : (
                                  m.text
                                )}
                              </BubbleContent>
                            </Bubble>
                            {m.role === "user" ? (
                              <MessageFooter>{m.sentAt}</MessageFooter>
                            ) : m.phase === "done" ? (
                              <MessageFooter>
                                <View className="flex-row items-center gap-1">
                                  <Badge variant="secondary" className="px-1.5">
                                    {model.label}
                                  </Badge>
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    accessibilityLabel="답변 공유"
                                    onPress={() => onShare(m.text)}
                                  >
                                    <Share2 size={14} color={icons.muted} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    accessibilityLabel="답변 다시 생성"
                                    onPress={onRetry}
                                    disabled={busy}
                                  >
                                    <RefreshCw size={14} color={icons.muted} />
                                  </Button>
                                </View>
                              </MessageFooter>
                            ) : null}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    ))}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton direction="end" />
              </MessageScroller>
            </MessageScrollerProvider>
          )}
          </>
  );
}

export function ChatComposer({
  pendingFiles,
  onRemoveFile,
  uploadPct,
  input,
  onInputChange,
  onAttach,
  onSend,
  busy,
  icons,
}: {
  pendingFiles: PendingFile[];
  onRemoveFile: (uid: string) => void;
  uploadPct: number | null;
  input: string;
  onInputChange: (value: string) => void;
  onAttach: () => void;
  onSend: () => void;
  busy: boolean;
  icons: ChatIconColors;
}) {
  return (
          <>
          <View className="border-t border-border px-4 py-2.5">
            {pendingFiles.length > 0 ? (
              <AttachmentGroup className="mb-2">
                {pendingFiles.map((f) => (
                  <Attachment
                    key={f.uid}
                    size="sm"
                    state={f.state}
                    className="max-w-60"
                  >
                    <AttachmentContent>
                      <AttachmentTitle>
                        {f.kind === "image" ? "▣ " : "▤ "}
                        {f.name}
                      </AttachmentTitle>
                      <AttachmentDescription>
                        {f.state === "uploading" ? "올리는 중…" : f.size}
                      </AttachmentDescription>
                    </AttachmentContent>
                    <AttachmentActions>
                      <AttachmentAction
                        accessibilityLabel={`${f.name} 첨부 취소`}
                        onPress={() => onRemoveFile(f.uid)}
                      >
                        ✕
                      </AttachmentAction>
                    </AttachmentActions>
                  </Attachment>
                ))}
              </AttachmentGroup>
            ) : null}
            {uploadPct != null ? (
              <Progress
                value={uploadPct}
                accessibilityLabel="첨부 업로드 진행"
                className="mb-2 h-1.5"
              />
            ) : null}
            <View className="flex-row items-end gap-1 rounded-xl border border-border bg-card p-1.5">
              <Button
                variant="ghost"
                size="icon"
                accessibilityLabel="파일 첨부"
                onPress={onAttach}
                className="shrink-0"
              >
                <Paperclip size={18} color={icons.fg} />
              </Button>
              <Textarea
                value={input}
                onChangeText={onInputChange}
                placeholder="UniKit UI에 대해 물어보세요"
                className="min-h-9 flex-1 border-0 bg-transparent px-1"
              />
              <Button
                size="icon"
                accessibilityLabel="보내기"
                onPress={onSend}
                disabled={!input.trim() || busy}
                className="shrink-0 rounded-full"
              >
                <ArrowUp size={18} color={icons.onPrimary} />
              </Button>
            </View>
          </View>
          </>
  );
}
