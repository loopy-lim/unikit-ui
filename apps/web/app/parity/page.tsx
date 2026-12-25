"use client";

import { useState } from "react";
import { Button } from "@unikit-bridge/ui";
import { ParityScenario } from "../../../../fixtures/parity/scenario";

export default function ParityPage() {
  const [submits, setSubmits] = useState(0);
  return (
    <main className="px-4 py-6" id="parity-top">
      <form onSubmit={(event) => {
        event.preventDefault();
        setSubmits((count) => count + 1);
      }}>
        <ParityScenario dialogBeforeActions={(
          <fieldset disabled className="sr-only"><button>이전 화면</button></fieldset>
        )} footer={(
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="link"><a href="#parity-top">설정 처음으로</a></Button>
            <Button type="submit" variant="secondary">설정 저장</Button>
            <Button asChild type="reset" variant="ghost"><button>선택 초기화</button></Button>
            <output>저장: {submits}회</output>
          </div>
        )} />
      </form>
    </main>
  );
}
