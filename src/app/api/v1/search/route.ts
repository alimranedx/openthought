import { NextResponse } from "next/server";
import { listPublicThoughtsPage } from "@/features/thoughts/service";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
} from "@/lib/thought-filters";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || undefined;
  const category = searchParams.get("category");
  const categories = searchParams.get("categories");
  const langParam = searchParams.get("language");
  const language =
    langParam === "en" || langParam === "bn" || langParam === "banglish" || langParam === "mixed"
      ? langParam
      : undefined;

  const user = await getAuthenticatedUser();
  const categorySlugs = user
    ? parseCategoryListParams(category, categories)
    : parseCategoryListParams(category, null).slice(0, 1);
  const dateRange = user
    ? normalizeUtcDateRange(
        searchParams.get("from") ?? undefined,
        searchParams.get("to") ?? undefined
      )
    : {};
  const { page, pageSize } = normalizePaginationParams(
    searchParams.get("page"),
    searchParams.get("perPage")
  );

  const { thoughts, pagination } = await listPublicThoughtsPage({
    search: q,
    categorySlugs,
    language,
    fromDate: dateRange.fromDate,
    toDate: dateRange.toDate,
    page,
    pageSize,
  });

  return NextResponse.json({ thoughts, pagination });
}
