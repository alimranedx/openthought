import { NextResponse } from "next/server";
import { addThoughtToCollection } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { collectionItemSchema } from "@/lib/validation/user";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = collectionItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    const item = await addThoughtToCollection(guard.user.id, id, parsed.data.thoughtId);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add thought to collection";
    const status = message === "Collection not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
