import type { UserConfig } from "vite";
import { one } from "one/vite";
import tailwindcss from "@tailwindcss/vite";

export default {
  plugins: [
    one({
      native: {
        app: {
          name: "UnikitOne",
          ios: { bundleId: "kr.ll3.unikit.one" },
          android: { applicationId: "kr.ll3.unikit.one" },
        },
      },
    }),
    tailwindcss(),
  ],
} satisfies UserConfig;
