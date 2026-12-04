import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminDashboardMetrics, listCategories } from "@/features/admin/service";
import { calculateProgressPercent } from "@/lib/admin-utils";
import { getAuthenticatedAdmin } from "@/lib/auth/session";
import { formatUtcDateTime } from "@/lib/format-date";

export const dynamic = "force-dynamic";

interface ProgressItem {
  label: string;
  sublabel: string;
  countText: string;
  percent: number;
  barClass: string;
}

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
    {
      label: "Total Thoughts",
      value: metrics.totalThoughts,
      hint: `${metrics.communityThoughts} shared by users · ${metrics.editorialThoughts} editorial`,
    },
    {
      label: "Public Approved",
      value: metrics.publicThoughts,
      hint: `${calculateProgressPercent(metrics.publicThoughts, metrics.totalThoughts)}% of total thoughts`,
    },
    {
      label: "Pending Review",
      value: metrics.pendingThoughts,
      hint: metrics.pendingThoughts > 0 ? "Needs moderator decision" : "Moderation queue clear",
    },
    {
      label: "Registered Users",
      value: metrics.totalRegisteredUsers,
      hint: `${metrics.activeUsers} active · +${metrics.newUsersLast7Days} this week`,
    },
    {
      label: "Active Categories",
      value: `${metrics.activeCategories} / ${metrics.totalCategories}`,
      hint: `${metrics.featuredCategories} featured on home`,
    },
    {
      label: "Reader Engagement",
      value: metrics.totalLikes + metrics.totalSaves,
      hint: `${metrics.totalLikes} likes · ${metrics.totalSaves} saves · ${metrics.totalCollections} collections`,
    },
  ];

  const reviewedCount = Math.max(0, metrics.totalThoughts - metrics.pendingThoughts);
  const progressBars: ProgressItem[] = [
    {
      label: "Thoughts Published Publicly",
      sublabel: "Approved & live in the public discovery library",
      countText: `${metrics.publicThoughts} / ${metrics.totalThoughts}`,
      percent: calculateProgressPercent(metrics.publicThoughts, metrics.totalThoughts),
      barClass: "bg-accent",
    },
    {
      label: "Moderation Queue Completion",
      sublabel: "Submissions reviewed vs awaiting approval",
      countText: `${reviewedCount} / ${metrics.totalThoughts}`,
      percent: calculateProgressPercent(reviewedCount, metrics.totalThoughts),
      barClass: "bg-emerald-600",
    },
    {
      label: "Community Thought Share",
      sublabel: "Thoughts contributed by registered community members",
      countText: `${metrics.communityThoughts} / ${metrics.totalThoughts}`,
      percent: calculateProgressPercent(metrics.communityThoughts, metrics.totalThoughts),
      barClass: "bg-amber-600",
    },
    {
      label: "Private Draft Ratio",
      sublabel: "Thoughts kept private by users and editors",
      countText: `${metrics.privateThoughts} / ${metrics.totalThoughts}`,
      percent: calculateProgressPercent(metrics.privateThoughts, metrics.totalThoughts),
      barClass: "bg-stone-500",
    },
    {
      label: "Active Registered Members",
      sublabel: "Accounts in active standing vs suspended",
      countText: `${metrics.activeUsers} / ${metrics.totalRegisteredUsers}`,
      percent: calculateProgressPercent(metrics.activeUsers, metrics.totalRegisteredUsers),
      barClass: "bg-accent",
    },
    {
      label: "Contributing Authors",
      sublabel: "Registered users who have shared at least one thought",
      countText: `${metrics.contributingUsersCount} / ${metrics.totalRegisteredUsers}`,
      percent: calculateProgressPercent(
        metrics.contributingUsersCount,
        metrics.totalRegisteredUsers
      ),
      barClass: "bg-sky-600",
    },
    {
      label: "Active Category Coverage",
      sublabel: "Enabled categories available for tagging & discovery",
      countText: `${metrics.activeCategories} / ${metrics.totalCategories}`,
      percent: calculateProgressPercent(metrics.activeCategories, metrics.totalCategories),
      barClass: "bg-accent",
    },
  ];

  const languageRows = [
    { key: "en", label: "English (en)", count: metrics.languageBreakdown.en, barClass: "bg-accent" },
    { key: "bn", label: "বাংলা (bn)", count: metrics.languageBreakdown.bn, barClass: "bg-amber-600" },
    {
      key: "banglish",
      label: "Banglish",
      count: metrics.languageBreakdown.banglish,
      barClass: "bg-sky-600",
    },
    {
      key: "mixed",
      label: "Mixed (EN + বাংলা)",
      count: metrics.languageBreakdown.mixed,
      barClass: "bg-stone-500",
    },
  ];

  const topCategories = [...categories]
    .sort((a, b) => b._count.thoughts - a._count.thoughts)
    .slice(0, 8);
  const maxCategoryCount = Math.max(1, topCategories[0]?._count.thoughts ?? 1);

  return (
    <AdminShell
      displayName={admin.displayName}
      roles={admin.roles}
      pendingCount={metrics.pendingThoughts}
      title="Platform Overview"
      subtitle="Live community sharing progress, user metrics, category coverage, and audit activity."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/admin/thoughts"
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            + Add Thought
          </Link>
          <Link
            href="/admin/categories"
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-subtle"
          >
            + Category
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top KPI cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-semibold text-foreground">{card.value}</p>
              <p className="mt-1 text-xs text-muted">{card.hint}</p>
            </div>
          ))}
        </section>

        {/* Progress Bars & Language Distribution */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Website Progress &amp; Sharing Metrics
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Live ratios across thoughts shared, moderation, registered users, and categories.
                </p>
              </div>
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
                Live MySQL
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {progressBars.map((item) => (
                <div key={item.label}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div>
                      <span className="font-medium text-foreground">{item.label}</span>
                      <span className="ml-2 hidden text-[11px] text-muted sm:inline">
                        · {item.sublabel}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-foreground">
                      {item.countText}{" "}
                      <span className="text-muted">({item.percent}%)</span>
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={item.label}
                    aria-valuenow={item.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle"
                  >
                    <div
                      className={`h-full rounded-full transition-all ${item.barClass}`}
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Language & Library Breakdown */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-foreground">Language Distribution</h2>
              <p className="mt-0.5 text-xs text-muted">
                Bilingual breakdown across {metrics.totalThoughts} active thought(s).
              </p>

              <div className="mt-4 space-y-3">
                {languageRows.map((row) => {
                  const pct = calculateProgressPercent(row.count, metrics.totalThoughts);
                  return (
                    <div key={row.key}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{row.label}</span>
                        <span className="font-mono text-[11px] text-muted">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-foreground">Library Depth</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border bg-background p-3">
                  <span className="text-muted">Revisions Saved</span>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {metrics.totalThoughtVersions}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <span className="text-muted">Private Collections</span>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {metrics.totalCollections}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <span className="text-muted">Public Profiles</span>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {metrics.publicProfileUsers}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <span className="text-muted">Unique Tags</span>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {metrics.totalTags}
                  </p>
                </div>
              </div>

              {metrics.thoughtTypeBreakdown.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {metrics.thoughtTypeBreakdown.map((item) => (
                    <span
                      key={item.type}
                      className="rounded-full border border-border bg-subtle px-2.5 py-0.5 text-[11px] text-foreground"
                    >
                      {item.type}: {item.count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Top Categories Progress & Pending Moderation + Audit Logs */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Top Categories by Thought Share
              </h2>
              <Link href="/admin/categories" className="text-xs font-medium text-accent hover:underline">
                Manage all ({categories.length}) →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {topCategories.map((cat) => {
                const pct = calculateProgressPercent(cat._count.thoughts, maxCategoryCount);
                return (
                  <Link
                    key={cat.id}
                    href={`/admin/thoughts?categoryId=${cat.id}`}
                    className="block rounded-lg border border-border/70 p-2.5 transition-colors hover:bg-subtle/60"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <span>{cat.icon}</span>
                        <span>{cat.nameEn}</span>
                        <span className="text-muted">({cat.nameBn})</span>
                      </span>
                      <span className="font-mono text-muted">{cat._count.thoughts}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-accent/80"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">
                  Moderation Queue ({metrics.pendingThoughts})
                </h2>
                <Link
                  href="/admin/thoughts?moderationStatus=pending"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Open queue →
                </Link>
              </div>
              {metrics.pendingQueue.length === 0 ? (
                <p className="mt-3 text-xs text-muted">
                  All user-submitted thoughts have been reviewed.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {metrics.pendingQueue.map((item) => (
                    <li key={item.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-foreground">
                          {item.title || item.content.slice(0, 60)}
                        </span>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          pending
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">
                        By {item.author?.displayName ?? "Community"} · {item.language}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Recent Admin Activity</h2>
                <Link href="/admin/users" className="text-xs font-medium text-accent hover:underline">
                  Users ({metrics.totalRegisteredUsers}) →
                </Link>
              </div>
              {metrics.recentAuditLogs.length === 0 ? (
                <p className="mt-3 text-xs text-muted">
                  No admin actions recorded yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {metrics.recentAuditLogs.map((log) => (
                    <li key={log.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <div className="min-w-0 truncate">
                        <span className="font-medium text-foreground">{log.action}</span>
                        <span className="ml-2 text-muted">
                          by {log.actor.displayName} · {log.targetType}
                        </span>
                      </div>
                      <time className="shrink-0 text-[11px] text-muted">
                        {formatUtcDateTime(log.createdAt)}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
