import { NextResponse } from "next/server";
import { listSavedThoughts, toggleSavedThought } from "@/features/thoughts/service";
import { requireUserApi } from "@/lib/auth/guards";
import { saveThoughtSchema } from "@/lib/validation/user";

export async function GET() {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  const saved = await listSavedThoughts(guard.user.id);
  return NextResponse.json({ saved });
}

export async function POST(request: Request) {
  const guard = await requireUserApi();
  if (guard.errorResponse) return guard.errorResponse;

  try {
    const body = await request.json();
    const parsed = saveThoughtSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    const result = await toggleSavedThought(guard.user.id, parsed.data.thoughtId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save thought";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
