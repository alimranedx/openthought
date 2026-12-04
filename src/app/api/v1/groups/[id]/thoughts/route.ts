import { NextResponse } from "next/server";
import { createUserThought, listGroupThoughtsPage } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import {
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
} from "@/lib/thought-filters";
import { userThoughtCreateSchema } from "@/lib/validation/user";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const { searchParams } = new URL(request.url);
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

    const { thoughts, pagination } = await listGroupThoughtsPage(guard.user.id, id, {
      categoryIds,
      search,
      fromDate: dateRange.fromDate,
      toDate: dateRange.toDate,
      page,
      pageSize,
    });

    return NextResponse.json({ thoughts, pagination });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load group thoughts";
    const status = message.includes("belong") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = userThoughtCreateSchema.safeParse({
      ...body,
      visibility: "group",
      groupId: id,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid group thought payload" },
        { status: 400 }
      );
    }

    const thought = await createUserThought(guard.user.id, parsed.data);
    return NextResponse.json({ thought }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to post to group";
    const status = message.includes("belong") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
