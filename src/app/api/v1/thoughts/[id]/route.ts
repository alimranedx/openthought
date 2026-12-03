import { NextResponse } from "next/server";
import { softDeleteUserThought, updateUserThought } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { userThoughtUpdateSchema } from "@/lib/validation/user";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = userThoughtUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid thought update" },
        { status: 400 }
      );
    }

    const thought = await updateUserThought(guard.user.id, id, parsed.data);
    return NextResponse.json({ thought });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update thought";
    const status = message === "Thought not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    await softDeleteUserThought(guard.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete thought";
    const status = message === "Thought not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
