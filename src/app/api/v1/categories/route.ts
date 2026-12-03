import { NextResponse } from "next/server";
import { listCategories } from "@/features/admin/service";

export async function GET() {
  const categories = await listCategories({ activeOnly: true });
  return NextResponse.json({ categories });
}
