import { NextResponse } from "next/server";
import { softDeleteAdminThought, updateAdminThoughtStatus } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { adminThoughtStatusSchema } from "@/lib/validation/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminThoughtStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update" },
        { status: 400 }
      );
    }

    const thought = await updateAdminThoughtStatus(guard.admin.id, id, parsed.data);
    return NextResponse.json({ thought });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update thought";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    await softDeleteAdminThought(guard.admin.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete thought";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
