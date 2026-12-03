import { NextResponse } from "next/server";
import { createUserCollection, listUserCollections } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { createCollectionSchema } from "@/lib/validation/user";

export async function GET() {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const collections = await listUserCollections(guard.user.id);
  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = createCollectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid collection details" },
        { status: 400 }
      );
    }

    const collection = await createUserCollection(guard.user.id, parsed.data);
    return NextResponse.json({ collection }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create collection";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
