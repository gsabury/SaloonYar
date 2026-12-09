"use client";

import { useActionState, useEffect, useTransition, type FormEvent } from "react";
import type { FormState } from "@/lib/forms";
import { toast } from "./toaster";

/**
 * Wraps a server action for a form. Submitting through onSubmit (instead of the
 * form `action` prop) keeps what the user typed when the server returns errors.
 */
export function useFormAction(action: (prev: FormState, data: FormData) => Promise<FormState>) {
  const [state, run, pending] = useActionState(action, {});
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (state.message) toast(state.message, state.ok ? "success" : "error");
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };

  return { state, onSubmit, pending };
}
