import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminThoughtsManager } from "@/components/admin/AdminThoughtsManager";
import {
  getAdminDashboardMetrics,
  getSystemSettings,
  listAdminThoughtsPage,
  listCategories,
} from "@/features/admin/service";
import { getAuthenticatedAdmin } from "@/lib/auth/session";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export const dynamic = "force-dynamic";

export default async function AdminThoughtsPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string; moderationStatus?: string }>;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const { categoryId, moderationStatus } = await searchParams;
  const validModeration =
    moderationStatus === "pending" ||
    moderationStatus === "approved" ||
    moderationStatus === "rejected" ||
    moderationStatus === "none"
      ? moderationStatus
      : undefined;

  const [categories, { thoughts, pagination }, metrics, settings] = await Promise.all([
    listCategories({ activeOnly: false }),
    listAdminThoughtsPage({
      categoryId: categoryId || undefined,
      moderationStatus: validModeration,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    }),
    getAdminDashboardMetrics(),
    getSystemSettings(),
  ]);

  const serializedThoughts = thoughts.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <AdminShell
      displayName={admin.displayName}
      roles={admin.roles}
      pendingCount={metrics.pendingThoughts}
      title="Thoughts CRUD & Moderation"
      subtitle="Create, edit, moderate, or remove bilingual thoughts with English & Bangla voice input."
    >
      <AdminThoughtsManager
        categories={categories}
        initialThoughts={serializedThoughts}
        initialPagination={pagination}
        initialFilterCategoryId={categoryId ?? ""}
        initialModerationStatus={validModeration ?? ""}
        defaultVoiceLocale={settings.defaultVoiceLocale}
      />
    </AdminShell>
  );
}
