import { NextResponse } from "next/server";
import { getSystemSettings, updateSystemSettings } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { adminSettingsUpdateSchema } from "@/lib/validation/admin";

export async function GET() {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = adminSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
        { status: 400 }
      );
    }

    const settings = await updateSystemSettings(guard.admin.id, parsed.data);
    return NextResponse.json({ settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
