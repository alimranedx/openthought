import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";

export async function GET() {
  let database = "ok";
  try {
    await getPrisma().$queryRaw`SELECT 1`;
  } catch {
    database = "error";
  }

  return NextResponse.json(
    {
      status: database === "ok" ? "ok" : "degraded",
      database,
      app: process.env.NEXT_PUBLIC_APP_NAME ?? "OpenThought",
      domain: process.env.NEXT_PUBLIC_APP_DOMAIN ?? "openthought.com",
      timestamp: new Date().toISOString(),
    },
    { status: database === "ok" ? 200 : 503 }
  );
}
