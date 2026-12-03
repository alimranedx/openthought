import { NextResponse } from "next/server";
import { listPublicThoughts } from "@/features/thoughts/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || undefined;
  const category = searchParams.get("category")?.trim() || undefined;
  const langParam = searchParams.get("language");
  const language =
    langParam === "en" || langParam === "bn" || langParam === "banglish" || langParam === "mixed"
      ? langParam
      : undefined;

  const thoughts = await listPublicThoughts({
    search: q,
    categorySlug: category,
    language,
  });

  return NextResponse.json({ thoughts });
}
