import { NextResponse } from "next/server";
import { listAdminUsersPage } from "@/features/admin/service";
import { requireAdminApi } from "@/lib/auth/guards";
import { normalizePaginationParams } from "@/lib/thought-filters";

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (guard.errorResponse) return guard.errorResponse;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("q")?.trim() || undefined;
  const statusParam = searchParams.get("status");
  const status =
    statusParam === "active" || statusParam === "suspended" ? statusParam : undefined;
  const { page, pageSize } = normalizePaginationParams(
    searchParams.get("page"),
    searchParams.get("perPage")
  );

  const data = await listAdminUsersPage({ search, status, page, pageSize });
  return NextResponse.json(data);
}
