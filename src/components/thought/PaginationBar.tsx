"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n";
import {
  ALLOWED_PAGE_SIZES,
  buildFilteredThoughtsHref,
  getPaginationWindow,
  type ThoughtRouteFilterParams,
} from "@/lib/thought-filters";

interface PaginationBarProps {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  locale?: Locale;
  routeFilters?: Omit<ThoughtRouteFilterParams, "page" | "perPage">;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
}

/**
 * Accessible pagination bar supporting both serializable URL-driven server routes
 * and callback-driven client lists.
 */
export function PaginationBar({
  page,
  pageSize,
  totalCount,
  totalPages,
  locale = "en",
  routeFilters,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const router = useRouter();
  const isBn = locale === "bn";

  if (totalCount === 0) {
    return null;
  }

  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalCount);
  const windowTokens = getPaginationWindow(page, totalPages);

  function buildUrl(targetPage: number, targetPageSize: number): string {
    return buildFilteredThoughtsHref({
      ...routeFilters,
      lang: routeFilters?.lang ?? locale,
      page: targetPage,
      perPage: targetPageSize,
    });
  }

  function renderNavControl(
    targetPage: number,
    label: string,
    isActive: boolean,
    isDisabled: boolean,
    key: string
  ) {
    const className = `inline-flex min-w-[32px] items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
      isActive
        ? "border-accent bg-accent text-white"
        : isDisabled
          ? "cursor-not-allowed border-border bg-background text-muted/50"
          : "border-border bg-surface text-foreground hover:bg-subtle"
    }`;

    if (isDisabled) {
      return (
        <span key={key} aria-disabled="true" className={className}>
          {label}
        </span>
      );
    }

    if (onPageChange) {
      return (
        <button
          key={key}
          type="button"
          onClick={() => onPageChange(targetPage)}
          aria-current={isActive ? "page" : undefined}
          className={className}
        >
          {label}
        </button>
      );
    }

    return (
      <Link
        key={key}
        href={buildUrl(targetPage, pageSize)}
        aria-current={isActive ? "page" : undefined}
        className={className}
      >
        {label}
      </Link>
    );
  }

  return (
    <nav
      aria-label={isBn ? "পৃষ্ঠা নেভিগেশন" : "Pagination"}
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-xs"
    >
      <div className="flex flex-wrap items-center gap-3 text-muted">
        <span>
          {isBn
            ? `মোট ${totalCount}টির মধ্যে ${startIndex}–${endIndex} দেখাচ্ছে`
            : `Showing ${startIndex}–${endIndex} of ${totalCount}`}
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span>{isBn ? "প্রতি পৃষ্ঠায়" : "Per page"}</span>
          <select
            aria-label={isBn ? "প্রতি পৃষ্ঠায় সংখ্যা" : "Results per page"}
            value={pageSize}
            onChange={(e) => {
              const nextSize = Number(e.target.value);
              if (onPageSizeChange) {
                onPageSizeChange(nextSize);
              } else {
                router.push(buildUrl(1, nextSize), { scroll: false });
              }
            }}
            className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground outline-none focus:border-accent"
          >
            {ALLOWED_PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {renderNavControl(
            Math.max(1, page - 1),
            isBn ? "‹ পূর্ববর্তী" : "‹ Prev",
            false,
            page <= 1,
            "prev"
          )}

          {windowTokens.map((token, idx) =>
            token === "ellipsis" ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-muted">
                …
              </span>
            ) : (
              renderNavControl(token, String(token), token === page, false, `page-${token}`)
            )
          )}

          {renderNavControl(
            Math.min(totalPages, page + 1),
            isBn ? "পরবর্তী ›" : "Next ›",
            false,
            page >= totalPages,
            "next"
          )}
        </div>
      )}
    </nav>
  );
}
