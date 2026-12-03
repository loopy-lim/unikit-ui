type PreviewHandle = {
  readBytes(length: number): Promise<Uint8Array>;
  close(): void;
};

export async function readPreview(handle: PreviewHandle, cancelled: () => boolean): Promise<string> {
  try {
    const decoder = new TextDecoder();
    let phase: "indent" | "hashes" | "gap" | "body" = "indent";
    let prefix = "";
    let meaningfulLength = 0;
    while (!cancelled()) {
      const bytes = await handle.readBytes(4096);
      const text = decoder.decode(bytes, { stream: bytes.length !== 0 });
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === "\n") {
          if (meaningfulLength) return prefix.slice(0, meaningfulLength);
          phase = "indent";
          continue;
        }
        if (phase !== "body") {
          if (/\s/.test(c)) {
            if (phase === "hashes") phase = "gap";
            continue;
          }
          if (c === "#" && phase !== "gap") {
            phase = "hashes";
            continue;
          }
          phase = "body";
        }
        if (prefix.length < 80) prefix += c;
        if (/\S/.test(c)) meaningfulLength = prefix.length;
        if (meaningfulLength === 80) return prefix;
      }
      if (!bytes.length) return prefix.slice(0, meaningfulLength);
    }
    return "";
  } finally {
    handle.close();
  }
}
