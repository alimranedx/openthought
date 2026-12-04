import type { Locale } from "@/i18n";

export const ALLOWED_PAGE_SIZES = [5, 10, 20] as const;
export const DEFAULT_PAGE_SIZE = 10;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "with",
]);

/**
 * Validates whether a string is a real YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Formats two optional YYYY-MM-DD strings into a single unified display string.
 */
export function formatDateRangeText(from?: string, to?: string): string {
  const cleanFrom = from && isValidIsoDate(from) ? from : "";
  const cleanTo = to && isValidIsoDate(to) ? to : "";
  if (cleanFrom && cleanTo) return `${cleanFrom} → ${cleanTo}`;
  if (cleanFrom) return `${cleanFrom} → ...`;
  if (cleanTo) return `... → ${cleanTo}`;
  return "";
}

/**
 * Parses a single-input date range string such as "2026-12-01 → 2026-12-04",
 * "2026-12-01 - 2026-12-04", "2026-12-01 to 2026-12-04", or a single date.
 * Automatically orders from <= to when both dates are valid.
 */
export function parseSingleDateRangeInput(raw: string): {
  from: string;
  to: string;
  valid: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { from: "", to: "", valid: true };
  }

  const matches = trimmed.match(/\d{4}-\d{2}-\d{2}/g);
  if (!matches || matches.length === 0 || matches.length > 2) {
    return { from: "", to: "", valid: false };
  }

  for (const m of matches) {
    if (!isValidIsoDate(m)) {
      return { from: "", to: "", valid: false };
    }
  }

  if (matches.length === 1) {
    return { from: matches[0], to: matches[0], valid: true };
  }

  const [first, second] = matches;
  return first <= second
    ? { from: first, to: second, valid: true }
    : { from: second, to: first, valid: true };
}

/**
 * Normalizes and converts YYYY-MM-DD strings into inclusive UTC start/end Date bounds.
 */
export function normalizeUtcDateRange(
  fromRaw?: string,
  toRaw?: string
): {
  from?: string;
  to?: string;
  fromDate?: Date;
  toDate?: Date;
} {
  let from = fromRaw && isValidIsoDate(fromRaw.trim()) ? fromRaw.trim() : undefined;
  let to = toRaw && isValidIsoDate(toRaw.trim()) ? toRaw.trim() : undefined;

  if (from && to && from > to) {
    [from, to] = [to, from];
  }

  return {
    from,
    to,
    fromDate: from ? new Date(`${from}T00:00:00.000Z`) : undefined,
    toDate: to ? new Date(`${to}T23:59:59.999Z`) : undefined,
  };
}

/**
 * Extracts unique search terms for related-thought matching across fields.
 * Keeps up to 5 meaningful tokens; falls back to all tokens if only stop words exist.
 */
export function extractSearchTerms(query?: string): string[] {
  const trimmed = query?.trim();
  if (!trimmed) return [];
  const rawTokens = Array.from(new Set(trimmed.split(/\s+/).filter(Boolean)));
  const meaningful = rawTokens.filter((token) => !STOP_WORDS.has(token.toLowerCase()));
  const selected = meaningful.length > 0 ? meaningful : rawTokens;
  return selected.slice(0, 5);
}

/**
 * Parses single and comma-separated category parameter values into a unique ordered list.
 */
export function parseCategoryListParams(
  single?: string | null,
  multiple?: string | null
): string[] {
  const list: string[] = [];
  if (single) {
    for (const item of single.split(",")) {
      const clean = item.trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
  }
  if (multiple) {
    for (const item of multiple.split(",")) {
      const clean = item.trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
  }
  return list;
}

/**
 * Normalizes page and perPage query params into valid positive numbers.
 */
export function normalizePaginationParams(
  pageParam?: string | number | null,
  perPageParam?: string | number | null
): { page: number; pageSize: number } {
  const rawPage =
    typeof pageParam === "number" ? pageParam : Number.parseInt(String(pageParam ?? "1"), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const rawPerPage =
    typeof perPageParam === "number"
      ? perPageParam
      : Number.parseInt(String(perPageParam ?? DEFAULT_PAGE_SIZE), 10);
  const pageSize = (ALLOWED_PAGE_SIZES as readonly number[]).includes(rawPerPage)
    ? rawPerPage
    : DEFAULT_PAGE_SIZE;

  return { page, pageSize };
}

export type PaginationToken = number | "ellipsis";

/**
 * Builds a compact page-number window with ellipses for large page counts.
 */
export function getPaginationWindow(
  currentPage: number,
  totalPages: number
): PaginationToken[] {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const tokens: PaginationToken[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) tokens.push("ellipsis");
  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }
  if (right < totalPages - 1) tokens.push("ellipsis");
  tokens.push(totalPages);

  return tokens;
}

export interface ThoughtRouteFilterParams {
  basePath?: "/" | "/search";
  lang?: Locale;
  q?: string;
  categories?: string[];
  from?: string;
  to?: string;
  page?: number;
  perPage?: number;
  hash?: string;
}

/**
 * Builds a canonical URL preserving active locale, search query, category filters,
 * date range, and pagination parameters.
 */
export function buildFilteredThoughtsHref(params: ThoughtRouteFilterParams): string {
  const basePath = params.basePath ?? "/";
  const query = new URLSearchParams();

  if (params.lang && params.lang !== "en") {
    query.set("lang", params.lang);
  }
  const cleanQ = params.q?.trim();
  if (cleanQ) {
    query.set("q", cleanQ);
  }

  const cleanCategories = Array.from(
    new Set((params.categories ?? []).map((c) => c.trim()).filter(Boolean))
  );
  if (cleanCategories.length === 1) {
    query.set("category", cleanCategories[0]);
  } else if (cleanCategories.length > 1) {
    query.set("categories", cleanCategories.join(","));
  }

  const normalizedRange = normalizeUtcDateRange(params.from, params.to);
  if (normalizedRange.from) query.set("from", normalizedRange.from);
  if (normalizedRange.to) query.set("to", normalizedRange.to);

  if (params.perPage && params.perPage !== DEFAULT_PAGE_SIZE) {
    query.set("perPage", String(params.perPage));
  }
  if (params.page && params.page > 1) {
    query.set("page", String(params.page));
  }

  const qs = query.toString();
  const path = qs ? `${basePath}?${qs}` : basePath;
  return params.hash ? `${path}#${params.hash}` : path;
}
