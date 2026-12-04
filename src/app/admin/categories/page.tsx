import { redirect } from "next/navigation";
import { AdminCategoriesManager } from "@/components/admin/AdminCategoriesManager";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminDashboardMetrics, listCategories } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [categories, metrics] = await Promise.all([
    listCategories({ activeOnly: false }),
    getAdminDashboardMetrics(),
  ]);

  return (
    <AdminShell
      displayName={admin.displayName}
      roles={admin.roles}
      pendingCount={metrics.pendingThoughts}
      title="Categories CRUD"
      subtitle="Create, edit, reorder, toggle visibility, or remove bilingual categories with voice support."
    >
      <AdminCategoriesManager initialCategories={categories} />
    </AdminShell>
  );
}
