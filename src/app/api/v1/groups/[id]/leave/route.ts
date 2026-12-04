import { NextResponse } from "next/server";
import { leaveUserGroup } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { id } = await context.params;
  try {
    await leaveUserGroup(guard.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to leave group";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
