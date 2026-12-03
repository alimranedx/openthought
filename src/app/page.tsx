import Link from "next/link";
import { HeroCaptureBar } from "@/components/capture/HeroCaptureBar";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { EditorialThoughtRow } from "@/components/thought/EditorialThoughtRow";
import { listCategories } from "@/features/admin/service";
import { listPublicThoughts } from "@/features/thoughts/service";
import { getDictionary, isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const resolved = await searchParams;
  const locale: Locale = isSupportedLocale(resolved.lang) ? resolved.lang : "en";
  const dict = getDictionary(locale);
  const selectedCategorySlug = resolved.category?.trim() || undefined;

  const [user, categories, thoughts] = await Promise.all([
    getAuthenticatedUser(),
    listCategories({ activeOnly: true }),
    listPublicThoughts({ categorySlug: selectedCategorySlug }),
  ]);

  const featuredCategories = categories.filter((c) => c.isFeatured);
  const displayCategories = featuredCategories.length > 0 ? featuredCategories : categories;

  function buildHref(params: { lang?: Locale; category?: string }) {
    const query = new URLSearchParams();
    const nextLang = params.lang ?? locale;
    if (nextLang !== "en") query.set("lang", nextLang);
    if (params.category) query.set("category", params.category);
    const qs = query.toString();
    return qs ? `/?${qs}` : "/";
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={displayCategories} user={user} />

      {/* Warm Stone Editorial Hero matching Paragraph aesthetic */}
      <section className="bg-[#6e6a65] px-6 pb-16 pt-12 text-center text-white sm:pb-20 sm:pt-14">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.15]">
            {locale === "bn"
              ? "প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।"
              : "Every thought deserves a place."}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            {locale === "bn"
              ? "অসমাপ্ত বাক্য, অনুভূতি ও উপলব্ধি ব্যক্তিগতভাবে সংরক্ষণ করুন এবং বাংলা ও ইংরেজিতে অর্থবহ ভাবনা আবিষ্কার করুন।"
              : "Discover words that capture what you feel, save unfinished sentences privately, and return whenever you are ready."}
          </p>

          <HeroCaptureBar isLoggedIn={Boolean(user)} locale={locale} />
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        {/* Dynamic MySQL Categories Bar */}
        <section className="mb-12 rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {locale === "bn" ? "বিষয়ভিত্তিক আবিষ্কার" : "What are you trying to express?"}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {locale === "bn"
                  ? "ডাটাবেজের ডাইনামিক ক্যাটাগরি থেকে বেছে নিন"
                  : "Filter thoughts dynamically by category"}
              </p>
            </div>
            {selectedCategorySlug && (
              <Link
                href={buildHref({ category: undefined })}
                className="rounded-full border border-border bg-subtle px-3 py-1 text-xs font-medium text-foreground hover:opacity-80"
              >
                {locale === "bn" ? "সব দেখুন" : "Show all"}
              </Link>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {displayCategories.map((cat) => {
              const isSelected = selectedCategorySlug === cat.slug;
              return (
                <Link
                  key={cat.id}
                  href={buildHref({ category: isSelected ? undefined : cat.slug })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-background text-foreground hover:bg-subtle"
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{locale === "bn" ? cat.nameBn : cat.nameEn}</span>
                  <span className={isSelected ? "text-white/80" : "text-muted"}>
                    ({cat._count.thoughts})
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Editorial Thoughts List */}
        <section>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {locale === "bn" ? "প্রকাশিত ভাবনাসমূহ" : "Explore Featured Thoughts"}
            </h2>
            <span className="text-xs text-muted">{thoughts.length} entries</span>
          </div>

          {thoughts.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted">{dict.common.emptyTitle}</div>
          ) : (
            <div>
              {thoughts.map((thought) => (
                <EditorialThoughtRow key={thought.id} thought={thought} locale={locale} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border bg-surface px-6 py-6 text-center text-xs text-muted">
        OpenThought ({dict.brand.domain}) · {dict.brand.tagline}
      </footer>
    </div>
  );
}
