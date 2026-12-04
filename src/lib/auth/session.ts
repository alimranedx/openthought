import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getPrisma } from "@/lib/db/prisma";

export const SESSION_COOKIE_NAME = "openthought_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const ADMIN_ROLES = new Set(["super_admin", "admin", "moderator"]);

export interface SessionPayload {
  userId: string;
  exp: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  phone: string | null;
  username: string;
  displayName: string;
  bio: string | null;
  preferredLocale: "en" | "bn";
  isProfilePublic: boolean;
  roles: string[];
}

export type AuthenticatedAdmin = AuthenticatedUser;

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be configured with at least 16 characters in production");
  }
  return "openthought-local-dev-secret-change-in-env";
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getAuthSecret()).update(encodedPayload).digest("base64url");
}

export function createSessionToken(userId: string, ttlSeconds = SESSION_TTL_SECONDS): string {
  const payload: SessionPayload = {
    userId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { userId: parsed.userId, exp: parsed.exp };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) return null;

  const user = await getPrisma().user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      phone: true,
      username: true,
      displayName: true,
      bio: true,
      preferredLocale: true,
      isProfilePublic: true,
      status: true,
      roles: {
        select: {
          role: { select: { name: true } },
        },
      },
    },
  });

  if (!user || user.status !== "active") return null;

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    preferredLocale: user.preferredLocale,
    isProfilePublic: user.isProfilePublic,
    roles: user.roles.map((r) => r.role.name),
  };
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  return user.roles.some((role) => ADMIN_ROLES.has(role)) ? user : null;
}
