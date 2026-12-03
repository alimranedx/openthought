import { NextResponse } from "next/server";
import { createUserThought, listUserThoughts } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { userThoughtCreateSchema } from "@/lib/validation/user";

export async function GET(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status =
    statusParam === "private" || statusParam === "pending" || statusParam === "public"
      ? statusParam
      : undefined;
  const categoryId = searchParams.get("categoryId") || undefined;
  const search = searchParams.get("q") || undefined;

  const thoughts = await listUserThoughts(guard.user.id, {
    status,
    categoryId,
    search,
  });

  return NextResponse.json({ thoughts });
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
