import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { EditorialThoughtRow } from "@/components/thought/EditorialThoughtRow";
import { listCategories } from "@/features/admin/service";
import { listPublicThoughts } from "@/features/thoughts/service";
import { isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; language?: string; lang?: string }>;
}) {
  const { q, category, language, lang } = await searchParams;
  const locale: Locale = isSupportedLocale(lang) ? lang : "en";
  const isBn = locale === "bn";

  const validLang =
    language === "en" || language === "bn" || language === "banglish" || language === "mixed"
      ? language
      : undefined;

  const [user, categories, thoughts] = await Promise.all([
    getAuthenticatedUser(),
    listCategories({ activeOnly: true }),
    listPublicThoughts({
      search: q?.trim() || undefined,
      categorySlug: category?.trim() || undefined,
      language: validLang,
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[#6e6a65] px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {isBn ? "প্রকাশিত ভাবনা খুঁজুন" : "Search OpenThought"}
          </h1>
          <form method="GET" action="/search" className="mt-5 grid gap-3 sm:grid-cols-12">
            {isBn && <input type="hidden" name="lang" value="bn" />}
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder={
                isBn ? "বাংলা বা ইংরেজিতে ভাবনা খুঁজুন..." : "Search thoughts in English or বাংলা..."
              }
              className="rounded-md border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/70 outline-none focus:border-white sm:col-span-6"
            />
            <select
              name="category"
              defaultValue={category ?? ""}
              className="rounded-md border border-white/25 bg-[#5a5652] px-3 py-2.5 text-sm text-white sm:col-span-3"
            >
              <option value="">{isBn ? "সব ক্যাটাগরি" : "All categories"}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.icon} {isBn ? c.nameBn : c.nameEn}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-md bg-white px-4 py-2.5 text-xs font-semibold text-[#2f2d2a] hover:opacity-90 sm:col-span-3"
            >
              {isBn ? "খুঁজুন ›" : "Search ›"}
            </button>
          </form>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <div className="border-b border-border pb-3 text-xs uppercase tracking-[0.14em] text-muted">
          {thoughts.length} public results
        </div>

        {thoughts.length === 0 ? (
          <p className="py-14 text-center text-sm text-muted">
            {isBn ? "কোনো মিল পাওয়া যায়নি।" : "No matching public thoughts found."}
          </p>
        ) : (
          <div>
            {thoughts.map((thought) => (
              <EditorialThoughtRow key={thought.id} thought={thought} locale={locale} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
