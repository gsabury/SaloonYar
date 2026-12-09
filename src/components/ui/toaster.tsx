"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, X } from "lucide-react";

type Toast = { id: number; message: string; type: "success" | "error" };

const FLASH_COOKIE = "sy_flash";
let listeners: ((t: Toast) => void)[] = [];
let nextId = 1;

/** Show a toast from any client component. */
export function toast(message: string, type: Toast["type"] = "success") {
  const t = { id: nextId++, message, type };
  listeners.forEach((l) => l(t));
}

function readFlash() {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${FLASH_COOKIE}=`));
  if (!raw) return;
  document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
  try {
    const { message, type } = JSON.parse(decodeURIComponent(raw.slice(FLASH_COOKIE.length + 1)));
    if (message) toast(message, type);
  } catch {}
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const pathname = usePathname();
  const search = useSearchParams();

  useEffect(() => {
    const add = (t: Toast) => {
      setToasts((list) => [...list, t]);
      setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), 4500);
    };
    listeners.push(add);
    return () => {
      listeners = listeners.filter((l) => l !== add);
    };
  }, []);

  // Pick up messages set by a server action before it redirected here.
  useEffect(() => {
    readFlash();
  }, [pathname, search]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 print:hidden z-[100] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg"
        >
          {t.type === "success" ? (
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          ) : (
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
          )}
          <p className="flex-1 text-sm text-slate-700">{t.message}</p>
          <button
            type="button"
            onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
