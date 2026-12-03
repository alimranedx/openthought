import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminDashboardMetrics, listCategories } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";
import { formatUtcDateTime } from "@/lib/format-date";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [metrics, categories] = await Promise.all([
    getAdminDashboardMetrics(),
    listCategories({ activeOnly: false }),
  ]);

  const statCards = [
    { label: "Total Thoughts", value: metrics.totalThoughts },
    { label: "Public Approved", value: metrics.publicThoughts },
    { label: "Private Thoughts", value: metrics.privateThoughts },
    { label: "Active Categories", value: `${metrics.activeCategories} / ${metrics.totalCategories}` },
    { label: "Active Users", value: metrics.totalUsers },
    { label: "Pending Review", value: metrics.pendingThoughts },
  ];

  return (
    <div className="min-h-screen bg-background">
      <AdminNav displayName={admin.displayName} roles={admin.roles} />

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-muted">
              Manage dynamic categories and curate bilingual thoughts for OpenThought.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/thoughts"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              + Add Thought by Category
            </Link>
            <Link
              href="/admin/categories"
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-subtle"
            >
              Manage Categories
            </Link>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{card.label}</p>
              <p className="mt-2 text-2xl font-semibold text-foreground">{card.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Dynamic Categories ({categories.length})
              </h2>
              <Link href="/admin/categories" className="text-xs font-medium text-accent hover:underline">
                Edit all →
              </Link>
            </div>
            <div className="mt-4 grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/admin/thoughts?categoryId=${cat.id}`}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-subtle"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span>{cat.icon}</span>
                    <span className="truncate font-medium text-foreground">{cat.nameEn}</span>
                  </span>
                  <span className="ml-2 text-xs text-muted">{cat._count.thoughts}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-foreground">Recent Admin Audit Logs</h2>
            {metrics.recentAuditLogs.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No admin actions recorded yet. Add a thought or category to see audit entries.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {metrics.recentAuditLogs.map((log) => (
                  <li key={log.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-medium text-foreground">{log.action}</span>
                      <span className="ml-2 text-xs text-muted">
                        by {log.actor.displayName} · {log.targetType}
                      </span>
                    </div>
                    <time className="text-xs text-muted">
                      {formatUtcDateTime(log.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
