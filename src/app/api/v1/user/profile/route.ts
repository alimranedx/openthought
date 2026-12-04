import { NextResponse } from "next/server";
import { updateUserProfile } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { updateProfileSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile update" },
        { status: 400 }
      );
    }

    const user = await updateUserProfile(guard.user.id, parsed.data);
    return NextResponse.json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update profile";
    const status =
      message.includes("already") || message.includes("taken") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
