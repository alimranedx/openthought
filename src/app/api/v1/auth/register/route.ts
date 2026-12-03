import { NextResponse } from "next/server";
import { registerUser } from "@/features/thoughts/service";
import { attachSessionCookie } from "@/lib/auth/cookie";
import { registerSchema } from "@/lib/validation/user";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const user = await registerUser(parsed.data);
    const response = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(response, user.id);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Registration failed";
    const status = message.includes("already") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
