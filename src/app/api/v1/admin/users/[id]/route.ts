import { NextResponse } from "next/server";
import { updateAdminUserStatus } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { adminUserStatusSchema } from "@/lib/validation/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminUserStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user status update" },
        { status: 400 }
      );
    }

    const user = await updateAdminUserStatus(guard.admin, id, parsed.data);
    return NextResponse.json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update user";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
