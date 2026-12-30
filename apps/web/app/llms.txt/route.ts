import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const dynamic = "force-static";

export async function GET() {
  const source = await readFile(resolve(process.cwd(), "../../llms.txt"), "utf8");
  return new Response(source, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
