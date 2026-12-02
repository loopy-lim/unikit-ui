"use client";

import { useState } from "react";
import { Pressable, Text, TextInput } from "@unikit-bridge/ui/primitives";

export default function BridgeContractPage() {
  const [clicks, setClicks] = useState(0);

  return (
    <main className="space-y-4 p-4">
      <h1 className="text-xl font-semibold">웹 브리지 동작 확인</h1>
      <div onClick={() => setClicks((count) => count + 1)}>
        <Pressable asChild disabled>
          <Text>비활성 슬롯</Text>
        </Pressable>
        <button type="button">클릭 확인</button>
      </div>
      <output>클릭: {clicks}회</output>
      <section dir="rtl" className="flex flex-col items-start gap-2">
        <TextInput accessibilityLabel="한 줄 입력" defaultValue="hello" />
        <TextInput accessibilityLabel="여러 줄 입력" defaultValue="hello" multiline />
      </section>
    </main>
  );
}
