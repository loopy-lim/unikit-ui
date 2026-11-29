import { tabs } from "@ui-sdk/core/tabs";
import { radioGroup } from "@ui-sdk/core/radio";

/** Fabric 키 핸들러 안에서 커널로 동기 발송하면 change→콜백 전파를 삼키는
 *  레이스가 계측 없이도 재현돼요(슬라이더·다이얼로그 — 탭·라디오 목록은 같은
 *  동기 경로가 무사해요). keydown·keyup 한 쌍을 마이크로태스크로 미뤄
 *  보내면 안정해요. 파트의 fire는 호출 시점의 바인딩 요소를 읽어요. */
export function sendKeyPair(
  part: { fire: (type: string, init: Record<string, unknown>) => unknown },
  key: string,
) {
  queueMicrotask(() => {
    part.fire("keydown", { key });
    part.fire("keyup", { key });
  });
}

export const TAB_PROPS = [
  { value: "a" },
  { value: "b" },
  { value: "c" },
  { value: "d", disabled: true },
] as const;
export const TAB_LABELS: Record<string, string> = { a: "A", b: "B", c: "C", d: "D(비활성)" };

export const RADIO_PROPS = [{ value: "a" }, { value: "b" }, { value: "c", disabled: true }] as const;
export const RADIO_LABELS: Record<string, string> = { a: "항목 A", b: "항목 B", c: "항목 C(비활성)" };

/** 문서 activeElement와 항목 레지스트리 비교 — 라벨로 돌려줘요. */
export function focusLabelOf(registry: Map<string, unknown>): string {
  const doc = (globalThis as { document?: { activeElement: unknown } }).document;
  const active = doc?.activeElement;
  for (const [key, element] of registry) {
    if (element === active) return key;
  }
  return active ? "(다른 요소)" : "(없음)";
}
