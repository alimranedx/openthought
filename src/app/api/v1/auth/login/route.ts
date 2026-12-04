import { NextResponse } from "next/server";
import { authenticateUser } from "@/features/thoughts/service";
import { attachSessionCookie } from "@/lib/auth/cookie";
import { loginSchema } from "@/lib/validation/user";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login details" },
        { status: 400 }
      );
    }

    const user = await authenticateUser(parsed.data.identifier, parsed.data.password);
    if (!user) {
      return NextResponse.json({ error: "Invalid phone, email/username, or password." }, { status: 401 });
    }

    const response = NextResponse.json({ user });
    attachSessionCookie(response, user.id);
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
