import { NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  getAuthenticatedUser,
  type AuthenticatedAdmin,
  type AuthenticatedUser,
} from "./session";

export async function requireUserApi(): Promise<
  { user: AuthenticatedUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { user };
}

export async function requireAdminApi(): Promise<
  { admin: AuthenticatedAdmin; errorResponse?: never } | { admin?: never; errorResponse: NextResponse }
> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { admin };
}
