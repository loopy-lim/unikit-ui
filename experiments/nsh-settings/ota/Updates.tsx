import { platform, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  checkForPackage, downloadPackage, restartToPackage, runningPackage, shellInfo, type PackageUpdate,
} from "nsh/updater";
import { localUpdateFeed } from "./local-feed";

type UpdateState =
  | { phase: "idle" | "checking" | "current" | "downloading" | "ready" | "restarting" }
  | { phase: "available"; update: PackageUpdate }
  | { phase: "error"; message: string };

function status(state: UpdateState) {
  switch (state.phase) {
    case "idle": return "Check for a signed update to this app’s UI.";
    case "checking": return "Checking the signed manifest…";
    case "current": return "No newer signed build is available.";
    case "available": return `Build ${state.update.build} (${state.update.version}) is available.`;
    case "downloading": return "Downloading and verifying the signed package…";
    case "ready": return "The verified update will run the next time the app starts.";
    case "restarting": return "Restarting…";
    case "error": return state.message;
  }
}

export function Updates() {
  const shell = shellInfo();
  const running = runningPackage();
  const state = signal<UpdateState>({ phase: "idle" });
  const mobile = platform.os === "ios" || platform.os === "android";
  const fail = (message: string, error: unknown) => {
    console.warn(message, error);
    state.set({ phase: "error", message });
  };
  const check = async () => {
    state.set({ phase: "checking" });
    try {
      const update = await checkForPackage(localUpdateFeed ? { url: localUpdateFeed } : undefined);
      state.set(update ? { phase: "available", update } : { phase: "current" });
    } catch (error) {
      fail("Could not verify or load the update feed.", error);
    }
  };
  const download = async () => {
    state.set({ phase: "downloading" });
    try {
      await downloadPackage();
      state.set({ phase: "ready" });
    } catch (error) {
      fail("Could not verify or download the update.", error);
    }
  };
  const restart = async () => {
    state.set({ phase: "restarting" });
    try {
      await restartToPackage();
    } catch (error) {
      fail("Restart the app manually to run the verified update.", error);
    }
  };
  const button = () => {
    switch (state().phase) {
      case "idle":
      case "current":
      case "error": return { title: "Check for update", action: check };
      case "available": return { title: "Download and verify", action: download };
      case "ready": return mobile ? null : { title: "Restart to update", action: restart };
      default: return null;
    }
  };

  return (
    <View class="gap-3 rounded-(--radius) border border-border bg-card p-4">
      <Text role="header" accessibilityLevel={2} class="text-lg font-semibold text-card-foreground">Signed updates</Text>
      {shell.packages ? (
        <>
          <Text class="text-sm text-card-foreground">{`Installed build ${shell.build} · Running build ${running?.build ?? shell.build}`}</Text>
          <Text class="text-sm text-muted-foreground">{status(state())}</Text>
          {button() && (
            <Button
              class="min-h-11 items-center justify-center rounded-(--radius) bg-primary px-4 active:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
              onPress={() => void button()?.action()}
            >
              <Text class="text-sm font-semibold text-primary-foreground">{button()?.title}</Text>
            </Button>
          )}
        </>
      ) : (
        <Text class="text-sm text-muted-foreground">Install a build with an OTA feed to check for signed updates.</Text>
      )}
    </View>
  );
}
