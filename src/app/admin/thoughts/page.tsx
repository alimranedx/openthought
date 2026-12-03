import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminThoughtsManager } from "@/components/admin/AdminThoughtsManager";
import { listAdminThoughts, listCategories } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminThoughtsPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string }>;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const { categoryId } = await searchParams;
  const [categories, thoughts] = await Promise.all([
    listCategories({ activeOnly: false }),
    listAdminThoughts({ categoryId: categoryId || undefined }),
  ]);

  const serializedThoughts = thoughts.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-background">
      <AdminNav displayName={admin.displayName} roles={admin.roles} />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Thoughts by Category</h1>
          <p className="mt-1 text-sm text-muted">
            Create, categorize, publish, or hide thoughts directly into the MySQL library.
          </p>
        </div>

        <AdminThoughtsManager
          categories={categories}
          initialThoughts={serializedThoughts}
          initialFilterCategoryId={categoryId ?? ""}
        />
      </main>
    </div>
  );
}
