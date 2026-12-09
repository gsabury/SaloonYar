import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center p-6 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-3 text-xl font-semibold text-slate-800">{t("pageNotFound")}</h1>
      <Link href="/" className="btn-primary mt-6">
        {t("goHome")}
      </Link>
    </div>
  );
}
