import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "storage");
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const IMAGE_TYPES: { ext: string; mime: string; test: (b: Buffer) => boolean }[] = [
  { ext: "jpg", mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: "png",
    mime: "image/png",
    test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: "webp",
    mime: "image/webp",
    test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
  },
];

export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(IMAGE_TYPES.map((t) => [t.ext, t.mime]));

export type PhotoError = "photoTooLarge" | "photoInvalid";

/** Checks the real file content (not the name) and stores it. Returns the stored relative path. */
export async function savePhoto(file: File, folder: string): Promise<{ path: string } | { error: PhotoError }> {
  if (file.size > MAX_PHOTO_BYTES) return { error: "photoTooLarge" };
  const buf = Buffer.from(await file.arrayBuffer());
  const type = IMAGE_TYPES.find((t) => t.test(buf));
  if (!type) return { error: "photoInvalid" };

  const rel = `${folder}/${randomUUID()}.${type.ext}`;
  await mkdir(path.join(UPLOAD_ROOT, folder), { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, rel), buf);
  return { path: rel };
}

export async function deleteUpload(rel: string | null | undefined): Promise<void> {
  if (!rel) return;
  const full = resolveUpload(rel);
  if (full) await unlink(full).catch(() => {});
}

/** Maps a stored relative path to a file on disk, refusing anything outside the upload folder. */
export function resolveUpload(rel: string): string | null {
  const full = path.resolve(UPLOAD_ROOT, rel);
  return full.startsWith(UPLOAD_ROOT + path.sep) ? full : null;
}

export function photoUrl(rel: string | null | undefined): string | null {
  return rel ? `/api/files/${rel}` : null;
}
