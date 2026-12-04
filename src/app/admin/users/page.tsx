import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";
import { getAdminDashboardMetrics, listAdminUsersPage } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [metrics, usersData] = await Promise.all([
    getAdminDashboardMetrics(),
    listAdminUsersPage({ page: 1, pageSize: DEFAULT_PAGE_SIZE }),
  ]);

  return (
    <AdminShell
      displayName={admin.displayName}
      roles={admin.roles}
      pendingCount={metrics.pendingThoughts}
      title="Registered Users"
      subtitle="Monitor member registrations, thought contributions, and account status."
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Registered Users
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-foreground">
              {metrics.totalRegisteredUsers}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Active Members
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-foreground">
              {metrics.activeUsers}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Contributors
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-foreground">
              {metrics.contributingUsersCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              New (Last 7 Days)
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-foreground">
              {metrics.newUsersLast7Days}
            </p>
          </div>
        </section>

        <AdminUsersManager
          currentAdminId={admin.id}
          initialUsers={usersData.users}
          initialPagination={usersData.pagination}
        />
      </div>
    </AdminShell>
  );
}
