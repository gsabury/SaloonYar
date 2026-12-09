import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Detects the language and handles the /fa and /ps URL prefixes.
// Access control runs in the pages and server actions themselves (src/lib/auth.ts),
// where the database can confirm the session and that the account is active.
export default createMiddleware(routing);

export const config = {
  // Everything except API routes, Next.js internals and files with an extension.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
