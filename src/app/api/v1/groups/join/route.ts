import { NextResponse } from "next/server";
import { joinUserGroupByCode } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { joinGroupSchema } from "@/lib/validation/user";

export async function POST(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = joinGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid invite code" },
        { status: 400 }
      );
    }

    const group = await joinUserGroupByCode(guard.user.id, parsed.data);
    return NextResponse.json({ group });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to join group";
    const status = message.includes("No group") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
