import { redirect } from "next/navigation";
import { AdminSettingsManager } from "@/components/admin/AdminSettingsManager";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminDashboardMetrics, getSystemSettings } from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [settings, metrics] = await Promise.all([
    getSystemSettings(),
    getAdminDashboardMetrics(),
  ]);

  return (
    <AdminShell
      displayName={admin.displayName}
      roles={admin.roles}
      pendingCount={metrics.pendingThoughts}
      title="Admin Settings"
      subtitle="Configure dynamic website settings, defaults, and your administrator account security."
    >
      <AdminSettingsManager
        initialSettings={settings}
        adminProfile={{
          displayName: admin.displayName,
          email: admin.email,
          username: admin.username,
          preferredLocale: admin.preferredLocale,
        }}
      />
    </AdminShell>
  );
}
