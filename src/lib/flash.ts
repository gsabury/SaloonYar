import "server-only";
import { cookies } from "next/headers";

export const FLASH_COOKIE = "sy_flash";

/** Shows a toast on the next page the user sees (used before a redirect). */
export async function setFlash(message: string, type: "success" | "error" = "success") {
  (await cookies()).set(FLASH_COOKIE, JSON.stringify({ message, type }), {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    httpOnly: false,
  });
}
