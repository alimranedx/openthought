import { NextResponse } from "next/server";
import { createAdminThought, listAdminThoughtsPage } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { normalizePaginationParams } from "@/lib/thought-filters";
import { adminThoughtInputSchema } from "@/lib/validation/admin";

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId") || undefined;
  const visibilityParam = searchParams.get("visibility");
  const visibility =
    visibilityParam === "public" ||
    visibilityParam === "private" ||
    visibilityParam === "unlisted"
      ? visibilityParam
      : undefined;
  const modParam = searchParams.get("moderationStatus");
  const moderationStatus =
    modParam === "none" ||
    modParam === "pending" ||
    modParam === "approved" ||
    modParam === "rejected" ||
    modParam === "flagged"
      ? modParam
      : undefined;
  const langParam = searchParams.get("language");
  const language =
    langParam === "en" ||
    langParam === "bn" ||
    langParam === "banglish" ||
    langParam === "mixed"
      ? langParam
      : undefined;
  const search = searchParams.get("q")?.trim() || undefined;
  const { page, pageSize } = normalizePaginationParams(
    searchParams.get("page"),
    searchParams.get("perPage")
  );

  const { thoughts, pagination } = await listAdminThoughtsPage({
    categoryId,
    visibility,
    moderationStatus,
    language,
    search,
    page,
    pageSize,
  });

  return NextResponse.json({ thoughts, pagination });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = adminThoughtInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid thought payload" },
        { status: 400 }
      );
    }

    const thought = await createAdminThought(guard.admin.id, parsed.data);
    return NextResponse.json({ thought }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save thought";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
