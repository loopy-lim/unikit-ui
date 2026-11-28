"use client";
/**
 * 데모 앱 채팅 화면(웹) — "UniKit UI 도우미".
 * message 족(MessageScroller·Message·Bubble) + attachment(업로드 Progress) +
 * select·sheet·slider·switch·field·separator + 헤더 ⋯ 오버플로우(DropdownMenu)를
 * 실제 앱 화면처럼 조합한 견본이다. 답변은 components/blocks/script.ts의 대본 스트리밍.
 * 엑스포 사본은 apps/expo/app/demo/chat.tsx — 화면 구조를 맞춘다(복사·수정 시 함께).
 * 웹 전용: Kbd Enter 힌트(+실동작), 답변 복사. 아이콘은 lucide-react(앱 코드 관행).
 * 대화 폭은 max-w-2xl로 제한해 데스크톱 가독 확보.
 */
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Copy,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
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
  Kbd,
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
  toast,
} from "@unikit-bridge/ui";
import { Pressable, Text, View } from "@unikit-bridge/ui/primitives";

import {
  DEMO_FILES,
  DEMO_MODELS,
  DEMO_SUGGESTIONS,
  answerFor,
  type DemoModel,
} from "./script";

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

export function AssistantHeader({
  model,
  onModelChange,
  onNewChat,
  onOpenSettings,
}: {
  model: DemoModel;
  onModelChange: (model: DemoModel) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <>
      {/** 헤더 — 모델 선택·새 대화·설정 */}
      <View className="flex h-14 shrink-0 flex-row items-center gap-2 border-b border-border px-4">
        <Avatar className="size-8">
          <AvatarFallback>무</AvatarFallback>
        </Avatar>
        <View className="min-w-0 flex-1 flex-col">
          <Text className="font-sans text-sm font-semibold text-foreground web:truncate">
            UniKit UI 도우미
          </Text>
          {/** 부제는 데스크톱 폭에서만 — 모바일에서는 감겨서 헤더가 지저분해진다 */}
          <Text className="hidden font-sans text-xs text-muted-foreground md:block">
            데모 대본 응답 · 가상 모델
          </Text>
        </View>
        <Select
          value={model.id}
          onValueChange={(id) => {
            const next = DEMO_MODELS.find((m) => m.id === id);
            if (next) onModelChange(next);
          }}
        >
          <SelectTrigger className="h-9 w-30">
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
        {/** ⋯ 오버플로우 — 아이콘 버튼 2개를 메뉴로 묶어 헤더 밀도를 줄인다
            (엑스포 사본과 같은 구성) */}
        <DropdownMenu>
          <DropdownMenuTrigger
            accessibilityLabel="더 보기"
            className="flex h-9 w-9 items-center justify-center rounded-md text-foreground web:transition-colors web:hover:bg-accent"
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onNewChat} className="gap-2">
              <Plus className="size-4 text-muted-foreground" /> 새 대화
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={onOpenSettings}
              className="gap-2"
            >
              <SlidersHorizontal className="size-4 text-muted-foreground" /> 설정
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </View>
    </>
  );
}

export function AssistantBody({
  messages,
  model,
  busy,
  onSuggestion,
  onCopy,
  onRetry,
}: {
  messages: ChatMessage[];
  model: DemoModel;
  busy: boolean;
  onSuggestion: (prompt: string) => void;
  onCopy: (text: string) => void;
  onRetry: () => void;
}) {
  return (
    <>
      {/** 본문 — 대화가 없으면 추천 질문, 있으면 스트리밍 목록(폭 제한) */}
      {messages.length === 0 ? (
        <View className="flex flex-1 items-center justify-center px-6 pb-16">
          <Empty className="w-full max-w-md">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Sparkles className="size-5" />
              </EmptyMedia>
              <EmptyTitle>무엇이 궁금하세요?</EmptyTitle>
              <EmptyDescription>
                UniKit UI에 대해 물어보세요. 답변은 미리 쓴 대본을 흘려 보내요.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="w-full gap-2">
              {DEMO_SUGGESTIONS.map((s) => (
                // Button은 children을 내부 Text로 감싸 한 줄로 흐르므로, 제목·설명
                // 두 줄 버튼은 Pressable(웹 <button>)에 직접 쌓아 만든다.
                <Pressable
                  key={s.title}
                  accessibilityLabel={s.title}
                  onPress={() => onSuggestion(s.prompt)}
                  className="flex w-full flex-col items-start gap-0.5 rounded-md border border-border bg-background px-4 py-3 text-left web:transition-colors web:outline-none web:focus-visible:ring-3 web:focus-visible:ring-ring/50 web:hover:bg-accent"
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
        </View>
      ) : (
        <MessageScrollerProvider>
          <MessageScroller className="min-h-0 w-full flex-1">
            <MessageScrollerViewport>
              <MessageScrollerContent className="mx-auto w-full max-w-2xl px-4 py-6">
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
                        <Bubble variant={m.role === "user" ? "default" : "outline"}>
                          <BubbleContent>
                            {m.phase === "thinking" ? (
                              <View className="flex flex-row items-center gap-2">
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
                            <View className="flex flex-row items-center gap-1">
                              <Badge variant="secondary" className="px-1.5">
                                {model.label}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                accessibilityLabel="답변 복사"
                                onPress={() => onCopy(m.text)}
                              >
                                <Copy className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                accessibilityLabel="답변 다시 생성"
                                onPress={onRetry}
                                disabled={busy}
                              >
                                <RefreshCw className="size-3.5" />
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

export function AssistantComposer({
  pendingFiles,
  onRemoveFile,
  uploadPct,
  input,
  onInputChange,
  onAttach,
  onSend,
  busy,
  onEnterKeyDown,
}: {
  pendingFiles: PendingFile[];
  onRemoveFile: (uid: string) => void;
  uploadPct: number | null;
  input: string;
  onInputChange: (value: string) => void;
  onAttach: () => void;
  onSend: () => void;
  busy: boolean;
  onEnterKeyDown: (event: {
    key: string;
    shiftKey?: boolean;
    isComposing?: boolean;
    preventDefault?: () => void;
  }) => void;
}) {
  return (
    <>
      {/** 작성 줄 — 첨부 미리보기 + 통합 입력 상자(대화 폭과 같은 max-w-2xl) */}
      <View className="shrink-0 border-t border-border px-4 py-3">
        <View className="mx-auto w-full max-w-2xl">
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
          <View className="flex-row items-end gap-1 rounded-xl border border-border bg-card p-1.5 web:focus-within:border-foreground/30">
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel="파일 첨부"
              onPress={onAttach}
              className="shrink-0"
            >
              <Paperclip className="size-4" />
            </Button>
            <Textarea
              value={input}
              onChangeText={onInputChange}
              onKeyDown={onEnterKeyDown}
              placeholder="UniKit UI에 대해 물어보세요"
              className="min-h-9 flex-1 resize-none border-0 bg-transparent px-2 shadow-none focus-visible:border-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <Button
              size="icon"
              accessibilityLabel="보내기"
              onPress={onSend}
              disabled={!input.trim() || busy}
              className="shrink-0 rounded-full"
            >
              <ArrowUp className="size-4" />
            </Button>
          </View>
          {/** 웹 전용 힌트 — Enter 실동작과 1:1(엑스포 사본에는 물리 키보드가 없어 없다) */}
          <View className="hidden flex-row items-center justify-end gap-1.5 pt-1.5 md:flex">
            <Text className="font-sans text-xs text-muted-foreground">
              Enter로 보내기 · Shift+Enter 줄바꿈
            </Text>
            <Kbd>↵</Kbd>
          </View>
        </View>
      </View>
    </>
  );
}
