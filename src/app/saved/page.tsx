import Link from "next/link";
import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { EditorialThoughtRow } from "@/components/thought/EditorialThoughtRow";
import { listCategories } from "@/features/admin/service";
import { listSavedThoughts } from "@/features/thoughts/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function SavedThoughtsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?next=/saved");
  }

  const { lang } = await searchParams;
  const locale = isSupportedLocale(lang) ? lang : user.preferredLocale;
  const [categories, savedEntries] = await Promise.all([
    listCategories({ activeOnly: true }),
    listSavedThoughts(user.id),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            Bookmarked Wisdom
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Saved Thoughts</h1>
          <p className="mt-1 text-sm text-white/80">
            Public expressions and passages you saved to revisit later.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        {savedEntries.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
            <p className="text-sm text-muted">You haven&apos;t saved any thoughts yet.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-lg bg-[var(--btn-editorial)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Explore Public Thoughts ›
            </Link>
          </div>
        ) : (
          <div>
            {savedEntries.map(({ thought }) => (
              <EditorialThoughtRow key={thought.id} thought={thought} locale={locale} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
