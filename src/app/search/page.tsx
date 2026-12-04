import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { EditorialThoughtRow } from "@/components/thought/EditorialThoughtRow";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { ThoughtsDiscoveryToolbar } from "@/components/thought/ThoughtsDiscoveryToolbar";
import { listCategories } from "@/features/admin/service";
import { listPublicThoughtsPage } from "@/features/thoughts/service";
import { isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
} from "@/lib/thought-filters";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    categories?: string;
    from?: string;
    to?: string;
    language?: string;
    lang?: string;
    page?: string;
    perPage?: string;
  }>;
}) {
  const { q, category, categories: categoriesParam, from, to, language, lang, page, perPage } =
    await searchParams;
  const locale: Locale = isSupportedLocale(lang) ? lang : "en";
  const isBn = locale === "bn";
  const queryText = q?.trim() ?? "";

  const validLang =
    language === "en" || language === "bn" || language === "banglish" || language === "mixed"
      ? language
      : undefined;

  const user = await getAuthenticatedUser();
  const isLoggedIn = Boolean(user);

  const selectedCategorySlugs = isLoggedIn
    ? parseCategoryListParams(category, categoriesParam)
    : parseCategoryListParams(category, null).slice(0, 1);

  const dateRange = isLoggedIn
    ? normalizeUtcDateRange(from, to)
    : { from: undefined, to: undefined, fromDate: undefined, toDate: undefined };

  const paginationParams = normalizePaginationParams(page, perPage);

  const [categories, { thoughts, pagination }] = await Promise.all([
    listCategories({ activeOnly: true }),
    listPublicThoughtsPage({
      search: queryText || undefined,
      categorySlugs: selectedCategorySlugs,
      language: validLang,
      fromDate: dateRange.fromDate,
      toDate: dateRange.toDate,
      page: paginationParams.page,
      pageSize: paginationParams.pageSize,
    }),
  ]);

  const toolbarKey = [
    queryText,
    selectedCategorySlugs.join(","),
    dateRange.from ?? "",
    dateRange.to ?? "",
    locale,
    paginationParams.pageSize,
  ].join("|");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {isBn ? "প্রকাশিত ভাবনা খুঁজুন" : "Search OpenThought"}
          </h1>
          <p className="mt-1 text-sm text-white/80">
            {isBn
              ? "শব্দ, বিষয় ও প্রকাশিত ভাবনার মধ্য থেকে খুঁজে নিন।"
              : "Discover related thoughts by keyword, topic, or filter."}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <ThoughtsDiscoveryToolbar
          key={toolbarKey}
          basePath="/search"
          locale={locale}
          isLoggedIn={isLoggedIn}
          categories={categories}
          initialQuery={queryText}
          initialSelectedSlugs={selectedCategorySlugs}
          initialFrom={dateRange.from ?? ""}
          initialTo={dateRange.to ?? ""}
          perPage={paginationParams.pageSize}
        />

        <div className="border-b border-border pb-3 text-xs uppercase tracking-[0.14em] text-muted">
          {pagination.totalCount} {isBn ? "টি ফলাফল" : "public results"}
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

        <PaginationBar
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          locale={locale}
          routeFilters={{
            basePath: "/search",
            lang: locale,
            q: queryText || undefined,
            categories: selectedCategorySlugs,
            from: dateRange.from,
            to: dateRange.to,
          }}
        />
      </main>
    </div>
  );
}
