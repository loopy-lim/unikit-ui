export type SdkCanvasFrame = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  colorSpace: "srgb" | "display-p3";
};

function frameByteLength(width: number, height: number, length?: number): number {
  const pixels = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || pixels > 1_048_576 || (length !== undefined && length !== pixels * 4)) {
    throw new RangeError("Invalid UI SDK canvas frame");
  }
  return pixels * 4;
}

export class SdkCanvas {
  width = 0;
  height = 0;
  private frame?: SdkCanvasFrame;
  private readonly listeners = new Set<(frame: SdkCanvasFrame) => void>();

  getContext(kind: string, options?: { colorSpace?: SdkCanvasFrame["colorSpace"] }) {
    if (kind !== "2d") return null;
    const colorSpace = options?.colorSpace ?? "srgb";
    return {
      createImageData: (width: number, height: number): SdkCanvasFrame => {
        return { width, height, data: new Uint8ClampedArray(frameByteLength(width, height)), colorSpace };
      },
      putImageData: (frame: SdkCanvasFrame, x: number, y: number) => {
        if (x !== 0 || y !== 0 || frame.width !== this.width || frame.height !== this.height) {
          throw new RangeError("UI SDK canvas expects a full frame at the origin");
        }
        this.frame = frame;
        for (const listener of this.listeners) listener(frame);
      },
    };
  }

  subscribe(listener: (frame: SdkCanvasFrame) => void): () => void {
    this.listeners.add(listener);
    if (this.frame) listener(this.frame);
    return () => { this.listeners.delete(listener); };
  }
}

const u32 = (n: number) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);

function concat(parts: Uint8Array[]) {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    all.set(part, offset);
    offset += part.length;
  }
  return all;
}

function pngChunk(name: string, data: Uint8Array) {
  const body = concat([Uint8Array.from(name, char => char.charCodeAt(0)), data]);
  let crc = -1;
  for (const byte of body) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return concat([u32(data.length), body, u32(~crc)]);
}

function zlibStore(bytes: Uint8Array) {
  const parts: Uint8Array[] = [Uint8Array.of(0x78, 0x01)];
  let a = 1;
  let b = 0;
  for (let offset = 0; offset < bytes.length;) {
    const block = bytes.subarray(offset, offset + 0xffff);
    const length = block.length;
    offset += length;
    parts.push(Uint8Array.of(Number(offset === bytes.length), length, length >>> 8, ~length, ~length >>> 8), block);
    for (const byte of block) {
      a = (a + byte) % 65521;
      b = (b + a) % 65521;
    }
  }
  parts.push(u32(b * 65536 + a));
  return concat(parts);
}

export function sdkCanvasPng({ width, height, data, colorSpace }: SdkCanvasFrame): Uint8Array {
  frameByteLength(width, height, data.length);
  const stride = width * 4;
  const scanlines = new Uint8Array((stride + 1) * height);
  for (let row = 0; row < height; row++) {
    scanlines.set(data.subarray(row * stride, (row + 1) * stride), row * (stride + 1) + 1);
  }
  const color = colorSpace === "display-p3"
    ? pngChunk("cICP", Uint8Array.of(12, 13, 0, 1))
    : pngChunk("sRGB", Uint8Array.of(0));
  return concat([
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    pngChunk("IHDR", concat([u32(width), u32(height), Uint8Array.of(8, 6, 0, 0, 0)])),
    color,
    pngChunk("IDAT", zlibStore(scanlines)),
    pngChunk("IEND", new Uint8Array()),
  ]);
}

export function sdkCanvasDataUri(frame: SdkCanvasFrame): string {
  const bytes = sdkCanvasPng(frame);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return `data:image/png;base64,${btoa(binary)}`;
}
