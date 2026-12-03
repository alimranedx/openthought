import { NextResponse } from "next/server";
import { createAdminThought, listAdminThoughts } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { adminThoughtInputSchema } from "@/lib/validation/admin";

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId") || undefined;
  const visibility = searchParams.get("visibility") as
    | "public"
    | "private"
    | "unlisted"
    | null;
  const language = searchParams.get("language") as
    | "en"
    | "bn"
    | "banglish"
    | "mixed"
    | null;
  const search = searchParams.get("q") || undefined;

  const thoughts = await listAdminThoughts({
    categoryId,
    visibility: visibility ?? undefined,
    language: language ?? undefined,
    search,
  });

  return NextResponse.json({ thoughts });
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
