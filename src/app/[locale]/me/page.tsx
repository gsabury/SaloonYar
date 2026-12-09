import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { displayName } from "@/lib/members";
import { MEMBER_ROLES } from "@/lib/roles";
import { photoUrl } from "@/lib/uploads";
import { Avatar } from "@/components/ui/avatar";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("memberArea");
  return { title: t("title") };
}

// Home for customers and players until their own features are built.
export default async function MemberHomePage() {
  const me = await requireUser(MEMBER_ROLES);
  const t = await getTranslations();
  const name = displayName(me);

  return (
    <div className="card mx-auto max-w-xl overflow-hidden text-center">
      <div className="h-24 bg-gradient-to-br from-primary to-primary-800" />
      <div className="-mt-12 px-6 pb-8">
        <Avatar src={photoUrl(me.photo)} name={name} className="mx-auto size-24 text-2xl ring-4 ring-white" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">{t("memberArea.welcome", { name })}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t(`roles.${me.role}`)} · {me.saloonName}
        </p>
        <p className="mt-6 text-slate-600">{t("memberArea.comingSoon")}</p>
      </div>
    </div>
  );
}
