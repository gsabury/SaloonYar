import { getTranslations, setRequestLocale } from "next-intl/server";
import { getBranding } from "@/lib/settings";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";

// Placeholder public home page; the real frontend comes in a later section.
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as "en");
  const [t, brand] = await Promise.all([getTranslations(), getBranding(locale)]);

  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-br from-primary-50 via-white to-secondary-50">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between p-6">
        <Logo src={brand.logo} alt={brand.title} className="h-12" />
        <LanguageSwitcher />
      </header>
      <section className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="sr-only">{brand.title}</h1>
        <Logo src={brand.logo} alt="" className="h-40 max-w-full sm:h-52" />
        <p className="mt-4 text-lg text-slate-600">{t("home.tagline")}</p>
        <Link href="/login" className="btn-secondary mt-8 px-6 py-3 text-base">
          {t("home.signIn")}
        </Link>
      </section>
    </main>
  );
}
