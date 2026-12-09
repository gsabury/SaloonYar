"use client";

/* eslint-disable @next/next/no-img-element -- images come from our own authenticated file route */
import { useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Eye, X } from "lucide-react";

export type DetailItem = { label: string; value: string | null | undefined; ltr?: boolean; full?: boolean };
export type DetailSection = { title: string; items: DetailItem[] };

type Props = {
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  /** Shown instead of the image when there is none. */
  placeholder: ReactNode;
  badge?: ReactNode;
  sections: DetailSection[];
  buttonLabel: string;
  footer?: ReactNode;
};

/** An eye button that opens a read-only popup with all details of a record. */
export function DetailsDialog({ title, subtitle, imageUrl, placeholder, badge, sections, buttonLabel, footer }: Props) {
  const t = useTranslations("common");
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="icon-btn hover:text-primary"
        title={buttonLabel}
        aria-label={buttonLabel}
      >
        <Eye className="size-4" />
      </button>

      <dialog
        ref={dialog}
        className="m-auto max-h-[90dvh] w-[min(42rem,calc(100%-2rem))] overflow-hidden rounded-2xl p-0 text-start whitespace-normal shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="relative bg-gradient-to-br from-primary to-primary-800 px-6 pt-6 pb-5 text-white">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="absolute end-3 top-3 flex size-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
              aria-label={t("close")}
            >
              <X className="size-5" />
            </button>
            <div className="flex items-center gap-4">
              <div className="shrink-0 rounded-2xl bg-white p-1 shadow-lg">
                {imageUrl ? <img src={imageUrl} alt="" className="size-20 rounded-xl object-contain" /> : placeholder}
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold break-words">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-primary-100">{subtitle}</p>}
                {badge && <div className="mt-2">{badge}</div>}
              </div>
            </div>
          </header>

          <div className="space-y-6 overflow-y-auto p-6">
            {sections.map((section) => (
              <section key={section.title}>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-secondary-600 uppercase">
                  <span className="h-3 w-1 rounded-full bg-secondary" />
                  {section.title}
                </h3>
                <dl className="grid gap-x-6 gap-y-4 rounded-xl border border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-2">
                  {section.items.map((item) => (
                    <div key={item.label} className={item.full ? "sm:col-span-2" : ""}>
                      <dt className="text-xs text-slate-500">{item.label}</dt>
                      <dd className="mt-0.5 text-sm font-medium break-words text-slate-800">
                        {item.value ? (
                          item.ltr ? (
                            <bdi dir="ltr">{item.value}</bdi>
                          ) : (
                            item.value
                          )
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>

          {footer && <footer className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">{footer}</footer>}
        </div>
      </dialog>
    </>
  );
}
