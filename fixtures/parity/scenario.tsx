import { useState, type ReactNode } from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
} from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

export function ParityScenario({ footer, dialogBeforeActions }: { footer?: ReactNode; dialogBeforeActions?: ReactNode }) {
  const [density, setDensity] = useState("일반");
  const [volume, setVolume] = useState(30);
  const [commits, setCommits] = useState(0);
  return (
    <View className="w-full max-w-lg self-center gap-6 rounded-lg border border-border bg-card p-4">
      <View className="gap-1">
        <Text accessibilityRole="heading" className="text-xl font-semibold text-card-foreground">표시 설정</Text>
        <Text className="text-sm text-muted-foreground">목록의 간격과 알림 소리를 설정해요.</Text>
      </View>
      <View className="gap-2">
        <Text className="text-sm font-medium text-card-foreground">목록 간격</Text>
        <Select name="density" defaultValue="일반" value={density} onValueChange={setDensity}>
          <SelectTrigger accessibilityLabel="목록 간격" testID="parity-density-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="일반">일반</SelectItem>
            <SelectItem value="좁게">좁게</SelectItem>
            <SelectItem value="넓게">넓게</SelectItem>
          </SelectContent>
        </Select>
        <Text testID="parity-density" className="text-sm text-muted-foreground">선택: {density}</Text>
      </View>
      <View className="gap-2">
        <Text className="text-sm font-medium text-card-foreground">알림 볼륨</Text>
        <Slider
          testID="parity-slider"
          accessibilityLabel="알림 볼륨"
          value={[volume]}
          step={10}
          className="h-11"
          onValueChange={([next]) => setVolume(next!)}
          onValueCommit={() => setCommits((count) => count + 1)}
        />
        <Text testID="parity-volume" className="text-sm text-muted-foreground">볼륨: {volume}, 확정: {commits}회</Text>
      </View>
      <Dialog>
        <DialogTrigger asChild>
          <Button>변경 사항 확인</Button>
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>변경 사항</DialogTitle>
          <DialogDescription>간격: {density}, 볼륨: {volume}</DialogDescription>
          {dialogBeforeActions}
          <DialogClose asChild>
            <Button variant="outline">편집으로 돌아가기</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
      {footer}
    </View>
  );
}
