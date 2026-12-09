import { readFile } from "node:fs/promises";
import { MIME_BY_EXT, resolveUpload } from "@/lib/uploads";

const NAME = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

/** Serves uploaded logo and favicon files. Public, because the sign-in page shows them. */
export async function GET(_req: Request, ctx: RouteContext<"/api/branding/[file]">) {
  const { file } = await ctx.params;
  const match = NAME.exec(file);
  const full = match && resolveUpload(`branding/${file}`);
  if (!match || !full) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME_BY_EXT[match[1]],
        // Every upload gets a new random name, so a file never changes.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
