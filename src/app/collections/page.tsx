import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { CollectionsManager } from "@/components/user/CollectionsManager";
import { listCategories } from "@/features/admin/service";
import { listUserCollections } from "@/features/thoughts/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?next=/collections");
  }

  const { lang } = await searchParams;
  const locale = isSupportedLocale(lang) ? lang : user.preferredLocale;
  const [categories, collections] = await Promise.all([
    listCategories({ activeOnly: true }),
    listUserCollections(user.id),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            Personal Organization
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Collections</h1>
          <p className="mt-1 text-sm text-white/80">
            Organize saved and private thoughts into private themed notebooks.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <CollectionsManager initialCollections={collections} />
      </main>
    </div>
  );
}
