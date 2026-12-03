import { NextResponse } from "next/server";
import { togglePublicThoughtLike } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";

export async function POST(
  _request: Request,
  context: { params: Promise<{ publicId: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { publicId } = await context.params;
  try {
    const result = await togglePublicThoughtLike(guard.user.id, publicId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to toggle like";
    const status = message === "Thought not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
