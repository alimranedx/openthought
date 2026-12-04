import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { SettingsForm } from "@/components/user/SettingsForm";
import { listCategories } from "@/features/admin/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?next=/settings");
  }

  const { lang } = await searchParams;
  const locale = isSupportedLocale(lang) ? lang : user.preferredLocale;
  const categories = await listCategories({ activeOnly: true });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            Account &amp; Privacy
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Settings</h1>
        </div>
      </section>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <SettingsForm user={user} locale={locale} />
      </main>
    </div>
  );
}
