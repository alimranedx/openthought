import { redirect } from "next/navigation";
import { AdminCategoriesManager } from "@/components/admin/AdminCategoriesManager";
import { AdminNav } from "@/components/admin/AdminNav";
import { listCategories } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const categories = await listCategories({ activeOnly: false });

  return (
    <div className="min-h-screen bg-background">
      <AdminNav displayName={admin.displayName} roles={admin.roles} />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dynamic Categories</h1>
          <p className="mt-1 text-sm text-muted">
            All discovery and admin thought categories are loaded dynamically from the MySQL{" "}
            <code className="font-mono">categories</code> table.
          </p>
        </div>

        <AdminCategoriesManager initialCategories={categories} />
      </main>
    </div>
  );
}
