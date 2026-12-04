import { NextResponse } from "next/server";
import { changeAdminPassword } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { adminPasswordChangeSchema } from "@/lib/validation/admin";

export async function PATCH(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = adminPasswordChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password payload" },
        { status: 400 }
      );
    }

    await changeAdminPassword(guard.admin.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to change password";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
