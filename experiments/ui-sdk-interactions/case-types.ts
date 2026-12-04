import type { SdkElement, SdkPrimitiveInstance } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

export interface InteractionContext {
  instance: SdkPrimitiveInstance;
  elements: Record<string, SdkElement>;
  click(name: string): void;
  key(name: string, key: string): void;
  input(name: string, value: string): void;
  expect(actual: unknown, expected: unknown): void;
  settle(): Promise<void>;
}

export interface InteractionCase {
  sdk: string;
  create(id: string): SdkPrimitiveInstance;
  parts: readonly { slot: string; props?: Record<string, unknown>; tag?: string; name?: string; text?: string }[];
  run(context: InteractionContext): void | Promise<void>;
}
