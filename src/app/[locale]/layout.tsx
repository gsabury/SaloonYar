import { Suspense, type CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Roboto, Vazirmatn } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { getBranding, getSettings } from "@/lib/settings";
import { routing } from "@/i18n/routing";
import { getDirection } from "@/i18n/config";
import { Toaster } from "@/components/ui/toaster";
import "../globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const brand = await getBranding(locale);
  return {
    title: { default: brand.title, template: `%s · ${brand.title}` },
    icons: {
      icon: brand.favicon,
      apple: brand.favicon === "/brand/icon.png" ? "/brand/apple-icon.png" : brand.favicon,
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const s = await getSettings();
  return { themeColor: s.primaryColor };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const s = await getSettings();
  // Brand colors from System Settings; globals.css mixes every shade from these two.
  const brandColors = { "--brand-primary": s.primaryColor, "--brand-secondary": s.secondaryColor } as CSSProperties;

  return (
    <html
      lang={locale}
      dir={getDirection(locale)}
      className={`${roboto.variable} ${vazirmatn.variable}`}
      style={brandColors}
    >
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          {children}
          <Suspense>
            <Toaster />
          </Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
