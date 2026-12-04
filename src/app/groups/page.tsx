import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { GroupsWorkspace } from "@/components/user/GroupsWorkspace";
import { listCategories } from "@/features/admin/service";
import { listGroupThoughtsPage, listUserGroups } from "@/features/thoughts/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ groupId?: string; lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?next=/groups");
  }

  const { groupId, lang } = await searchParams;
  const locale = isSupportedLocale(lang) ? lang : user.preferredLocale;
  const isBn = locale === "bn";

  const [categories, groups] = await Promise.all([
    listCategories({ activeOnly: true }),
    listUserGroups(user.id),
  ]);

  const initialSelectedGroup =
    (groupId ? groups.find((g) => g.id === groupId) : undefined) ?? groups[0] ?? null;

  const initialFeed = initialSelectedGroup
    ? await listGroupThoughtsPage(user.id, initialSelectedGroup.id, {
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      })
    : {
        thoughts: [],
        pagination: {
          page: 1,
          pageSize: DEFAULT_PAGE_SIZE,
          totalCount: 0,
          totalPages: 1,
        },
      };

  const serializedGroups = groups.map((g) => ({
    id: g.id,
    slug: g.slug,
    name: g.name,
    description: g.description,
    inviteCode: g.inviteCode,
    myRole: g.myRole,
    members: g.members.map((m) => ({
      role: m.role,
      user: m.user,
    })),
    _count: g._count,
  }));

  const serializedThoughts = initialFeed.thoughts.map((t) => ({
    id: t.id,
    publicId: t.publicId,
    title: t.title,
    content: t.content,
    language: t.language,
    thoughtType: t.thoughtType,
    updatedAt: t.updatedAt.toISOString(),
    author: t.author,
    categories: t.categories,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-6xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            {isBn ? `কমিউনিটি সার্কেল · @${user.username}` : `Shared Circles · @${user.username}`}
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            {isBn ? "ইউজার গ্রুপ ও সার্কেল" : "User Groups"}
          </h1>
          <p className="mt-1 text-sm text-white/80">
            {isBn
              ? "একাধিক গ্রুপ তৈরি করুন বা ইনভাইট কোড দিয়ে যুক্ত হোন এবং নির্দিষ্ট গ্রুপে আপনার ভাবনা শেয়ার করুন।"
              : "Belong to multiple groups, collaborate via invite codes, and post thoughts directly to any chosen group."}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <GroupsWorkspace
          currentUserId={user.id}
          locale={locale}
          categories={categories}
          initialGroups={serializedGroups}
          initialSelectedGroupId={initialSelectedGroup?.id ?? null}
          initialThoughts={serializedThoughts}
          initialPagination={initialFeed.pagination}
        />
      </main>
    </div>
  );
}
