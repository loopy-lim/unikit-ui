import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle, AlertDialogTrigger,
  Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger,
  Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerOverlay, DrawerPortal, DrawerTitle, DrawerTrigger,
  buttonVariants,
} from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

function DeleteConfirmation({ triggerLabel, backdrop }: { triggerLabel: string; backdrop: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger className={buttonVariants({ variant: "outline" })}>{triggerLabel}</AlertDialogTrigger>
      <AlertDialogPortal>
        <AlertDialogOverlay testID={backdrop} className="bg-black/60" />
        <AlertDialogContent>
          <AlertDialogTitle>삭제 확인</AlertDialogTitle>
          <AlertDialogDescription>배경을 눌러도 닫히지 않아요.</AlertDialogDescription>
          <AlertDialogCancel>삭제 취소</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialog>
  );
}

export function OverlayPartsScenario() {
  const trigger = buttonVariants({ variant: "outline" });
  return (
    <View className="w-full max-w-lg self-center gap-4 p-6">
      <Text accessibilityRole="heading" className="text-xl font-semibold text-foreground">직접 조합한 오버레이</Text>
      <Dialog>
        <DialogTrigger className={trigger}>안내 열기</DialogTrigger>
        <DialogPortal>
          <DialogOverlay testID="dialog-backdrop" />
          <DialogContent showCloseButton={false}>
            <DialogTitle>안내</DialogTitle>
            <DialogDescription>배경을 눌러 닫을 수 있어요.</DialogDescription>
            <DialogClose className={trigger}>안내 닫기</DialogClose>
            <DeleteConfirmation triggerLabel="안내에서 삭제 확인" backdrop="nested-alert-backdrop" />
          </DialogContent>
        </DialogPortal>
      </Dialog>
      <DeleteConfirmation triggerLabel="삭제 확인 열기" backdrop="alert-backdrop" />
      <Drawer>
        <DrawerTrigger className={trigger}>필터 열기</DrawerTrigger>
        <DrawerPortal>
          <DrawerOverlay testID="drawer-backdrop" />
          <DrawerContent className="p-6" direction="left">
            <DrawerTitle>필터</DrawerTitle>
            <DrawerDescription>왼쪽에서 나타나는 패널이에요.</DrawerDescription>
            <DrawerClose className={trigger}>필터 닫기</DrawerClose>
          </DrawerContent>
        </DrawerPortal>
      </Drawer>
    </View>
  );
}
