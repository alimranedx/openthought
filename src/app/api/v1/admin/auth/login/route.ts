import { NextResponse } from "next/server";
import { authenticateAdmin } from "@/features/admin/service";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { adminLoginSchema } from "@/lib/validation/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login payload" },
        { status: 400 }
      );
    }

    const admin = await authenticateAdmin(parsed.data.identifier, parsed.data.password);
    if (!admin) {
      return NextResponse.json(
        { error: "Invalid credentials or insufficient admin permissions." },
        { status: 401 }
      );
    }

    const token = createSessionToken(admin.id);
    const response = NextResponse.json({ admin });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to process login request." }, { status: 500 });
  }
}
