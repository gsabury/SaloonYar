import { z } from "zod";
import type messages from "../../messages/en.json";

export type ErrorKey = keyof (typeof messages)["errors"];

export type FormState = {
  errors?: Record<string, ErrorKey>;
  message?: string;
  /** Set when the action succeeded without redirecting; `message` is then a success message. */
  ok?: boolean;
};

/** Trimmed text; empty becomes undefined so optional fields stay null in the database. */
export const optionalText = (max = 150) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined), z.string().max(max).optional());

export const requiredText = (max = 150) =>
  z.preprocess((v) => (typeof v === "string" ? v.trim() : ""), z.string().min(1, "required").max(max));

export const PHONE_RE = /^\+?[0-9][0-9\s-]{5,19}$/;
export const USERNAME_RE = /^\+?[A-Za-z0-9._-]{3,60}$/;

export const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" && v.trim() !== "" ? v.trim().toLowerCase() : undefined),
  z.email("invalidEmail").max(150).optional(),
);

export const optionalPhone = z.preprocess(
  (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined),
  z.string().regex(PHONE_RE, "invalidPhone").optional(),
);

export const optionalPassword = z.preprocess(
  (v) => (typeof v === "string" && v !== "" ? v : undefined),
  z.string().min(8, "passwordLength").max(128, "passwordLength").optional(),
);

/** Turns zod issues into { field: errorKey }, keeping the first error per field. */
export function fieldErrors(error: z.ZodError): Record<string, ErrorKey> {
  const out: Record<string, ErrorKey> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (out[field]) continue;
    out[field] = (issue.message as ErrorKey) in KNOWN ? (issue.message as ErrorKey) : "required";
  }
  return out;
}

const KNOWN: Record<ErrorKey, true> = {
  required: true,
  invalidEmail: true,
  invalidPhone: true,
  invalidUsername: true,
  usernameTaken: true,
  passwordLength: true,
  photoTooLarge: true,
  photoInvalid: true,
  invalidProvince: true,
  fixErrors: true,
  generic: true,
  notFound: true,
  selfAction: true,
  pageNotFound: true,
  goHome: true,
  wrongPassword: true,
  passwordMismatch: true,
  invalidColor: true,
  invalidAge: true,
};

/** Postgres unique-violation, e.g. two people saving the same username at once. */
export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
