"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n";
import {
  CategoryMultiSelect,
  type SelectableCategoryOption,
} from "@/components/thought/CategoryMultiSelect";
import { DateRangeInput } from "@/components/thought/DateRangeInput";
import { buildFilteredThoughtsHref } from "@/lib/thought-filters";

interface ThoughtsDiscoveryToolbarProps {
  basePath?: "/" | "/search";
  locale: Locale;
  isLoggedIn: boolean;
  categories: SelectableCategoryOption[];
  initialQuery: string;
  initialSelectedSlugs: string[];
  initialFrom: string;
  initialTo: string;
  perPage: number;
}

/**
 * Search and discovery filter toolbar rendered above the editorial feed.
 * Guests get keyword search; logged-in users also get single-input date range and
 * searchable multi-select category filters.
 */
export function ThoughtsDiscoveryToolbar({
  basePath = "/",
  locale,
  isLoggedIn,
  categories,
  initialQuery,
  initialSelectedSlugs,
  initialFrom,
  initialTo,
  perPage,
}: ThoughtsDiscoveryToolbarProps) {
  const router = useRouter();
  const isBn = locale === "bn";

  const [query, setQuery] = useState(initialQuery);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(initialSelectedSlugs);
  const [dateRange, setDateRange] = useState({ from: initialFrom, to: initialTo });

  function navigateWithFilters(overrides?: {
    q?: string;
    categories?: string[];
    from?: string;
    to?: string;
  }) {
    const href = buildFilteredThoughtsHref({
      basePath,
      lang: locale,
      q: overrides?.q !== undefined ? overrides.q : query,
      categories:
        overrides?.categories !== undefined ? overrides.categories : selectedSlugs,
      from: isLoggedIn ? (overrides?.from !== undefined ? overrides.from : dateRange.from) : undefined,
      to: isLoggedIn ? (overrides?.to !== undefined ? overrides.to : dateRange.to) : undefined,
      perPage,
      page: 1,
    });
    router.push(href, { scroll: false });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    navigateWithFilters();
  }

  const hasActiveFilters = Boolean(
    initialQuery ||
      initialSelectedSlugs.length > 0 ||
      (isLoggedIn && (initialFrom || initialTo))
  );

  const selectedCategoryObjects = categories.filter((c) =>
    initialSelectedSlugs.includes(c.slug)
  );

  return (
    <section
      aria-label={isBn ? "ভাবনা খুঁজুন ও ফিল্টার করুন" : "Search and filter thoughts"}
      className="mb-8 rounded-xl border border-border bg-surface p-3.5 shadow-2xs sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
      >
        {/* Related thought search bar */}
        <div className="relative flex flex-1 items-center rounded-lg border border-border bg-background px-3 focus-within:border-accent">
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="mr-2 shrink-0 text-muted"
          >
            <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M10.75 10.75L14 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isBn
                ? "সম্পর্কিত ভাবনা, বিষয় বা শব্দ খুঁজুন..."
                : "Search related thoughts, topics, or keywords..."
            }
            aria-label={isBn ? "সম্পর্কিত ভাবনা খুঁজুন" : "Search related thoughts"}
            className="min-h-[36px] w-full bg-transparent py-1.5 text-xs text-foreground placeholder:text-muted outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (initialQuery) {
                  navigateWithFilters({ q: "" });
                }
              }}
              aria-label={isBn ? "অনুসন্ধান মুছুন" : "Clear search text"}
              className="ml-1 rounded p-0.5 text-xs text-muted hover:bg-subtle hover:text-foreground"
            >
              ×
            </button>
          )}
        </div>

        {/* Logged-in advanced filters: single-input date range + searchable multiselect category */}
        {isLoggedIn && (
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <DateRangeInput
              from={dateRange.from}
              to={dateRange.to}
              locale={locale}
              onChange={setDateRange}
              onApply={(nextRange) =>
                navigateWithFilters({ from: nextRange.from, to: nextRange.to })
              }
            />

            <CategoryMultiSelect
              categories={categories}
              selectedValues={selectedSlugs}
              valueKey="slug"
              locale={locale}
              onChange={setSelectedSlugs}
              onApply={(nextCategories) =>
                navigateWithFilters({ categories: nextCategories })
              }
            />
          </div>
        )}

        <button
          type="submit"
          className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[var(--btn-editorial)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          {isBn ? "খুঁজুন ›" : "Search ›"}
        </button>
      </form>

      {/* Active filter summary pills */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5 text-[11px]">
          <span className="font-medium text-muted">
            {isBn ? "সক্রিয় ফিল্টার:" : "Active filters:"}
          </span>

          {initialQuery && (
            <Link
              href={buildFilteredThoughtsHref({
                basePath,
                lang: locale,
                q: "",
                categories: initialSelectedSlugs,
                from: isLoggedIn ? initialFrom : undefined,
                to: isLoggedIn ? initialTo : undefined,
                perPage,
                page: 1,
              })}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-subtle px-2.5 py-0.5 text-foreground hover:opacity-80"
            >
              <span>“{initialQuery}”</span>
              <span aria-hidden="true" className="text-muted">×</span>
            </Link>
          )}

          {isLoggedIn && (initialFrom || initialTo) && (
            <Link
              href={buildFilteredThoughtsHref({
                basePath,
                lang: locale,
                q: initialQuery,
                categories: initialSelectedSlugs,
                from: undefined,
                to: undefined,
                perPage,
                page: 1,
              })}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-subtle px-2.5 py-0.5 text-foreground hover:opacity-80"
            >
              <span>
                {initialFrom || "..."} → {initialTo || "..."}
              </span>
              <span aria-hidden="true" className="text-muted">×</span>
            </Link>
          )}

          {selectedCategoryObjects.map((cat) => (
            <Link
              key={cat.id}
              href={buildFilteredThoughtsHref({
                basePath,
                lang: locale,
                q: initialQuery,
                categories: initialSelectedSlugs.filter((s) => s !== cat.slug),
                from: isLoggedIn ? initialFrom : undefined,
                to: isLoggedIn ? initialTo : undefined,
                perPage,
                page: 1,
              })}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-accent hover:opacity-80"
            >
              <span>{cat.icon}</span>
              <span>{isBn ? cat.nameBn : cat.nameEn}</span>
              <span aria-hidden="true">×</span>
            </Link>
          ))}

          <Link
            href={buildFilteredThoughtsHref({
              basePath,
              lang: locale,
              perPage,
              page: 1,
            })}
            scroll={false}
            className="ml-1 font-medium text-accent hover:underline"
          >
            {isBn ? "সব ফিল্টার মুছুন" : "Clear all"}
          </Link>
        </div>
      )}
    </section>
  );
}
