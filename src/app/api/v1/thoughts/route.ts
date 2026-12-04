import { NextResponse } from "next/server";
import { createUserThought, listUserThoughtsPage } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import {
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
} from "@/lib/thought-filters";
import { userThoughtCreateSchema } from "@/lib/validation/user";

export async function GET(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status =
    statusParam === "private" ||
    statusParam === "pending" ||
    statusParam === "public" ||
    statusParam === "group"
      ? statusParam
      : undefined;
  const usageParam = searchParams.get("usageStatus");
  const usageStatus =
    usageParam === "unused" ||
    usageParam === "next_use" ||
    usageParam === "used" ||
    usageParam === "revisit"
      ? usageParam
      : undefined;
  const isFavorite = searchParams.get("isFavorite") === "true" ? true : undefined;
  const groupId = searchParams.get("groupId")?.trim() || undefined;
  const categoryIds = parseCategoryListParams(
    searchParams.get("categoryId"),
    searchParams.get("categoryIds")
  );
  const search = searchParams.get("q")?.trim() || undefined;
  const dateRange = normalizeUtcDateRange(
    searchParams.get("from") ?? undefined,
    searchParams.get("to") ?? undefined
  );
  const { page, pageSize } = normalizePaginationParams(
    searchParams.get("page"),
    searchParams.get("perPage")
  );

  const { thoughts, pagination } = await listUserThoughtsPage(guard.user.id, {
    status,
    isFavorite,
    usageStatus,
    groupId,
    categoryIds,
    search,
    fromDate: dateRange.fromDate,
    toDate: dateRange.toDate,
    page,
    pageSize,
  });

  return NextResponse.json({ thoughts, pagination });
}

export async function POST(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = userThoughtCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid thought payload" },
        { status: 400 }
      );
    }

    const thought = await createUserThought(guard.user.id, parsed.data);
    return NextResponse.json({ thought }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save thought";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
