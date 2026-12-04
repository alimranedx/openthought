import { NextResponse } from "next/server";
import { createUserGroup, listUserGroups } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { createGroupSchema } from "@/lib/validation/user";

export async function GET() {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const groups = await listUserGroups(guard.user.id);
  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid group payload" },
        { status: 400 }
      );
    }

    const group = await createUserGroup(guard.user.id, parsed.data);
    return NextResponse.json({ group }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create group";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
