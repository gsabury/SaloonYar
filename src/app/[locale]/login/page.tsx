import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getBranding } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { homePath } from "@/lib/roles";
import { redirect } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import Image from "next/image";
import playerPhoto from "@/assets/login-player.webp";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("title") };
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) return redirect({ href: homePath(user.role), locale: await getLocale() });

  const [t, brand] = await Promise.all([getTranslations(), getBranding(await getLocale())]);

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-slate-100 p-3 sm:p-6">
      <div aria-hidden className="absolute -end-40 -top-40 size-[32rem] rounded-full bg-secondary/20 blur-3xl" />
      <div aria-hidden className="absolute -start-40 -bottom-40 size-[32rem] rounded-full bg-primary/15 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white p-2.5 shadow-xl shadow-primary-900/10 sm:p-3 lg:grid-cols-2 lg:gap-3">
        {/* Left: system title and description over a futsal photo */}
        <section className="relative hidden min-h-[36rem] flex-col overflow-hidden rounded-[1.75rem] bg-primary p-10 text-white lg:flex xl:p-12">
          <Image
            src={playerPhoto}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 1024px) 500px, 0px"
            className="object-cover object-[50%_70%]"
          />
          {/* Brand-color tint: strong behind the text, light over the player. */}
          <div aria-hidden className="absolute inset-0 bg-linear-to-b from-primary from-5% via-primary/55 via-35% to-transparent to-60%" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-primary/60 to-transparent" />
          <div className="relative">
            <p className="text-4xl leading-tight font-bold xl:text-[2.75rem]">{brand.title}</p>
            <div className="mt-5 h-1.5 w-16 rounded-full bg-secondary" />
            <p className="mt-5 max-w-sm leading-relaxed text-primary-50">{t("auth.heroText")}</p>
          </div>
        </section>

        {/* Right: logo, welcome text and the sign-in form */}
        <section className="relative flex flex-col px-5 py-6 sm:px-10 sm:py-8 xl:px-14">
          <div className="flex justify-end">
            <LanguageSwitcher />
          </div>
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8 lg:py-12">
            <Logo src={brand.logo} alt={brand.title} className="h-24 max-w-full self-center" />
            <h1 className="mt-8 text-center text-3xl font-bold text-slate-900">{t("auth.welcome")}</h1>
            <p className="mt-2 text-center text-sm text-slate-500">{t("auth.subtitle")}</p>
            <LoginForm />
          </div>
        </section>
      </div>

      <p className="relative mt-6 text-xs text-slate-500">
        © {new Date().getFullYear()} {brand.title}
      </p>
    </main>
  );
}
