"use client";

import { useRef, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LoaderCircle, Pencil, Power, PowerOff, Trash2, TriangleAlert } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "./toaster";

type Props = {
  editHref: string;
  active: boolean;
  onToggle: (active: boolean) => Promise<{ message: string }>;
  onDelete: () => Promise<{ message: string }>;
  deleteTitle: string;
  deleteText: string;
  /** Extra buttons shown first, e.g. a "view details" button. */
  before?: ReactNode;
};

/** View, edit, activate/deactivate and delete buttons for one table row. */
export function RowActions({ editHref, active, onToggle, onDelete, deleteTitle, deleteText, before }: Props) {
  const t = useTranslations("common");
  const te = useTranslations("errors");
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ message: string }>) =>
    start(async () => {
      try {
        const { message } = await fn();
        if (message) toast(message);
        dialog.current?.close();
        router.refresh();
      } catch {
        toast(te("generic"), "error");
      }
    });

  return (
    <div className="flex items-center justify-end gap-1">
      {before}
      <Link href={editHref} className="icon-btn" title={t("edit")} aria-label={t("edit")}>
        <Pencil className="size-4" />
      </Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => onToggle(!active))}
        className={`icon-btn ${active ? "hover:text-amber-600" : "hover:text-emerald-600"}`}
        title={active ? t("deactivate") : t("activate")}
        aria-label={active ? t("deactivate") : t("activate")}
      >
        {active ? <PowerOff className="size-4" /> : <Power className="size-4" />}
      </button>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="icon-btn hover:bg-red-50 hover:text-red-600"
        title={t("delete")}
        aria-label={t("delete")}
      >
        <Trash2 className="size-4" />
      </button>

      <dialog
        ref={dialog}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl p-0 shadow-xl backdrop:bg-slate-900/50"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="p-6 text-start">
          <div className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
              <TriangleAlert className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900">{deleteTitle}</h3>
              <p className="mt-1.5 text-sm whitespace-normal text-slate-600">{deleteText}</p>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="btn-ghost">
              {t("cancel")}
            </button>
            <button type="button" disabled={pending} onClick={() => run(onDelete)} className="btn-danger">
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              {t("delete")}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
