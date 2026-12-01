"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@unikit-bridge/ui";

export default function LongListPage() {
  return (
    <main className="p-4">
      <Select defaultValue="1">
        <SelectTrigger accessibilityLabel="페이지 선택"><SelectValue /></SelectTrigger>
        <SelectContent>
          {Array.from({ length: 50 }, (_, index) => {
            const value = String(index + 1);
            return <SelectItem key={value} value={value}>페이지 {value}</SelectItem>;
          })}
        </SelectContent>
      </Select>
    </main>
  );
}
