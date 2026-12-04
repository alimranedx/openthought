import { NextResponse } from "next/server";
import { changeUserPassword } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { userPasswordChangeSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = userPasswordChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password payload" },
        { status: 400 }
      );
    }

    await changeUserPassword(guard.user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to change password";
    const status = message.includes("incorrect") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
