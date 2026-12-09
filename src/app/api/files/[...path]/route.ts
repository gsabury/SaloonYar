import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { MIME_BY_EXT, resolveUpload } from "@/lib/uploads";

export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...path]">) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });

  const { path: parts } = await ctx.params;
  const full = resolveUpload(parts.join("/"));
  const mime = MIME_BY_EXT[path.extname(parts.at(-1) ?? "").slice(1)];
  if (!full || !mime) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": mime,
        // File names are random and never reused, so they can be cached for a long time.
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
