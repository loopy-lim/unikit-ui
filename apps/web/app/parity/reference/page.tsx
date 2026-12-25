"use client";

import { useState } from "react";
import { Button } from "@/registry/new-york-v4/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/new-york-v4/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/new-york-v4/ui/select";
import { Slider } from "@/registry/new-york-v4/ui/slider";

export default function ShadcnReference() {
  const [density, setDensity] = useState("일반");
  const [volume, setVolume] = useState(30);
  const [commits, setCommits] = useState(0);
  const [submits, setSubmits] = useState(0);
  return (
    <main className="px-4 py-6" id="parity-top">
      <section className="mx-auto flex w-full max-w-lg flex-col gap-6 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold text-card-foreground">표시 설정</h1>
          <p className="text-sm text-muted-foreground">목록의 간격과 알림 소리를 설정해요.</p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-card-foreground">목록 간격</p>
          <Select value={density} onValueChange={setDensity}>
            <SelectTrigger aria-label="목록 간격"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="일반">일반</SelectItem>
              <SelectItem value="좁게">좁게</SelectItem>
              <SelectItem value="넓게">넓게</SelectItem>
            </SelectContent>
          </Select>
          <p data-testid="parity-density" className="text-sm text-muted-foreground">선택: {density}</p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-card-foreground">알림 볼륨</p>
          <Slider
            data-testid="parity-slider"
            aria-label="알림 볼륨"
            value={[volume]}
            step={10}
            className="h-11"
            onValueChange={([next]) => setVolume(next!)}
            onValueCommit={() => setCommits((count) => count + 1)}
          />
          <p data-testid="parity-volume" className="text-sm text-muted-foreground">볼륨: {volume}, 확정: {commits}회</p>
        </div>
        <Dialog>
          <DialogTrigger asChild><Button className="w-full">변경 사항 확인</Button></DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogTitle>변경 사항</DialogTitle>
            <DialogDescription>간격: {density}, 볼륨: {volume}</DialogDescription>
            <DialogClose asChild><Button variant="outline">편집으로 돌아가기</Button></DialogClose>
          </DialogContent>
        </Dialog>
        <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}>
          <Button asChild variant="link"><a href="#parity-top">설정 처음으로</a></Button>
          <Button type="submit" variant="secondary">설정 저장</Button>
          <Button type="reset" variant="ghost" onClick={() => setDensity("일반")}>선택 초기화</Button>
          <output>저장: {submits}회</output>
        </form>
      </section>
    </main>
  );
}
