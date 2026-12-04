import Link from "next/link";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { EditorialHero } from "@/components/layout/EditorialHero";
import { CategorySliderBar } from "@/components/thought/CategorySliderBar";
import { EditorialThoughtRow } from "@/components/thought/EditorialThoughtRow";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { ThoughtsDiscoveryToolbar } from "@/components/thought/ThoughtsDiscoveryToolbar";
import { getSystemSettings, listCategories } from "@/features/admin/service";
import { listPublicThoughtsPage } from "@/features/thoughts/service";
import { getDictionary, isSupportedLocale, type Locale } from "@/i18n";
import { getActiveAnnouncementText } from "@/lib/admin-utils";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  buildFilteredThoughtsHref,
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
} from "@/lib/thought-filters";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    lang?: string;
    q?: string;
    category?: string;
    categories?: string;
    from?: string;
    to?: string;
    page?: string;
    perPage?: string;
  }>;
}) {
  const resolved = await searchParams;
  const locale: Locale = isSupportedLocale(resolved.lang) ? resolved.lang : "en";
  const dict = getDictionary(locale);
  const queryText = resolved.q?.trim() ?? "";

  const [user, settings] = await Promise.all([
    getAuthenticatedUser(),
    getSystemSettings(),
  ]);
  const isLoggedIn = Boolean(user);

  const selectedCategorySlugs = isLoggedIn
    ? parseCategoryListParams(resolved.category, resolved.categories)
    : parseCategoryListParams(resolved.category, null).slice(0, 1);

  const dateRange = isLoggedIn
    ? normalizeUtcDateRange(resolved.from, resolved.to)
    : { from: undefined, to: undefined, fromDate: undefined, toDate: undefined };

  const { page, pageSize } = normalizePaginationParams(
    resolved.page,
    resolved.perPage ?? settings.defaultFeedPageSize
  );
  const announcementText = getActiveAnnouncementText(settings, locale);

  const [categories, { thoughts, pagination }] = await Promise.all([
    listCategories({ activeOnly: true }),
    listPublicThoughtsPage({
      search: queryText || undefined,
      categorySlugs: selectedCategorySlugs,
      fromDate: dateRange.fromDate,
      toDate: dateRange.toDate,
      page,
      pageSize,
    }),
  ]);

  const featuredCategories = categories.filter((c) => c.isFeatured);
  const displayCategories = featuredCategories.length > 0 ? featuredCategories : categories;
  const selectedCategories = categories.filter((c) =>
    selectedCategorySlugs.includes(c.slug)
  );

  const toolbarKey = [
    queryText,
    selectedCategorySlugs.join(","),
    dateRange.from ?? "",
    dateRange.to ?? "",
    locale,
    pageSize,
  ].join("|");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={displayCategories} user={user} />

      {announcementText && (
        <div className="border-b border-border bg-accent-soft px-6 py-2 text-center text-xs font-medium text-accent">
          {announcementText}
        </div>
      )}

      {/* Illustrated Warm Stone Editorial Hero */}
      <EditorialHero
        isLoggedIn={isLoggedIn}
        locale={locale}
        taglineEn={settings.siteTaglineEn}
        taglineBn={settings.siteTaglineBn}
      />

      {/* Full-width Dynamic Categories Slider Strip */}
      <CategorySliderBar
        categories={displayCategories}
        locale={locale}
        selectedCategorySlugs={selectedCategorySlugs}
        filterContext={{
          q: queryText || undefined,
          from: dateRange.from,
          to: dateRange.to,
          perPage: pageSize,
        }}
      />

      <main
        id="thoughts-feed"
        className="mx-auto w-full max-w-5xl flex-1 scroll-mt-4 px-6 pb-12 pt-8 sm:pt-10"
      >
        {/* Search & Logged-in Filters Toolbar */}
        <ThoughtsDiscoveryToolbar
          key={toolbarKey}
          basePath="/"
          locale={locale}
          isLoggedIn={isLoggedIn}
          categories={categories}
          initialQuery={queryText}
          initialSelectedSlugs={selectedCategorySlugs}
          initialFrom={dateRange.from ?? ""}
          initialTo={dateRange.to ?? ""}
          perPage={pageSize}
        />

        {/* Editorial Thoughts List */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                {locale === "bn" ? "প্রকাশিত ভাবনাসমূহ" : "Explore Featured Thoughts"}
              </h2>
              {selectedCategories.map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                >
                  <span>{cat.icon}</span>
                  <span>{locale === "bn" ? cat.nameBn : cat.nameEn}</span>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted">
              {(selectedCategorySlugs.length > 0 || queryText || dateRange.from || dateRange.to) && (
                <Link
                  href={buildFilteredThoughtsHref({ lang: locale, perPage: pageSize })}
                  scroll={false}
                  className="font-medium text-accent hover:underline"
                >
                  {locale === "bn" ? "সব দেখুন" : "Show all"}
                </Link>
              )}
              <span>
                {pagination.totalCount} {locale === "bn" ? "টি ভাবনা" : "entries"}
              </span>
            </div>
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

          <PaginationBar
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalCount={pagination.totalCount}
            totalPages={pagination.totalPages}
            locale={locale}
            routeFilters={{
              basePath: "/",
              lang: locale,
              q: queryText || undefined,
              categories: selectedCategorySlugs,
              from: dateRange.from,
              to: dateRange.to,
              hash: "thoughts-feed",
            }}
          />
        </section>
      </main>

      <footer className="border-t border-border bg-surface px-6 py-6 text-center text-xs text-muted">
        OpenThought. · {dict.brand.tagline}
      </footer>
    </div>
  );
}
