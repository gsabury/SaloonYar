"use client";

/* eslint-disable @next/next/no-img-element -- local preview of the chosen file */
import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Camera, X } from "lucide-react";
import type { ErrorKey } from "@/lib/forms";

type Props = {
  /** Form field for the file; a hidden `remove<Name>` = "1" is sent when the current image is removed. */
  name: string;
  removeName: string;
  current: string | null;
  label: string;
  hint: string;
  chooseLabel: string;
  removeLabel: string;
  error?: ErrorKey;
  /** Shown when there is no image. */
  placeholder: ReactNode;
  shape?: "circle" | "square";
};

export function ImagePicker({ name, removeName, current, label, hint, chooseLabel, removeLabel, error, placeholder, shape = "circle" }: Props) {
  const t = useTranslations("errors");
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(current);
  const [removed, setRemoved] = useState(false);
  const rounded = shape === "circle" ? "rounded-full" : "rounded-2xl";

  return (
    <section className="card flex flex-col items-center gap-5 p-5 sm:flex-row sm:p-6">
      <div className="relative shrink-0">
        {preview ? (
          <img
            src={preview}
            alt=""
            className={`size-24 ${rounded} ring-4 ring-primary-50 ${shape === "circle" ? "object-cover" : "bg-white object-contain p-1"}`}
          />
        ) : (
          placeholder
        )}
        {preview && (
          <button
            type="button"
            onClick={() => {
              setPreview(null);
              setRemoved(true);
              if (fileRef.current) fileRef.current.value = "";
            }}
            className="absolute -end-1 -top-1 flex size-7 items-center justify-center rounded-full bg-white text-slate-500 shadow ring-1 ring-slate-200 hover:text-red-600"
            aria-label={removeLabel}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="text-center sm:text-start">
        <p className="font-medium text-slate-800">{label}</p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
        {error && <p className="mt-1 text-xs text-red-600">{t(error)}</p>}
        <label className="btn-ghost mt-3 cursor-pointer">
          <Camera className="size-4" />
          {chooseLabel}
          <input
            ref={fileRef}
            type="file"
            name={name}
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setPreview(URL.createObjectURL(f));
                setRemoved(false);
              }
            }}
          />
        </label>
        {removed && <input type="hidden" name={removeName} value="1" />}
      </div>
    </section>
  );
}
