import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { MyThoughtsWorkspace } from "@/components/user/MyThoughtsWorkspace";
import { listCategories } from "@/features/admin/service";
import { listUserGroups, listUserThoughtsPage } from "@/features/thoughts/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export default async function MyThoughtsPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string; lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?next=/my-thoughts");
  }

  const { draft, lang } = await searchParams;
  const locale = isSupportedLocale(lang) ? lang : user.preferredLocale;
  const isBn = locale === "bn";
  const [categories, { thoughts, pagination }, groups] = await Promise.all([
    listCategories({ activeOnly: true }),
    listUserThoughtsPage(user.id, { page: 1, pageSize: DEFAULT_PAGE_SIZE }),
    listUserGroups(user.id),
  ]);

  const serialized = thoughts.map((t) => ({
    ...t,
    updatedAt: t.updatedAt.toISOString(),
    versions: t.versions.map((v) => ({
      id: v.id,
      versionNum: v.versionNum,
      source: v.source,
      createdAt: v.createdAt.toISOString(),
    })),
  }));

  const groupSummaries = groups.map((g) => ({
    id: g.id,
    slug: g.slug,
    name: g.name,
    inviteCode: g.inviteCode,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[var(--bg-editorial-banner)] px-6 py-10 text-white transition-colors">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            {isBn
              ? `শুধু আপনার ভাবনা · @${user.username}`
              : `Your Thoughts Only · @${user.username}`}
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            {isBn ? "আমার ভাবনাসমূহ" : "My Thoughts"}
          </h1>
          <p className="mt-1 text-sm text-white/80">
            {isBn
              ? "এখানে শুধু আপনার নিজের ভাবনাগুলো দেখা যায়। ব্যক্তিগত রাখুন, পাবলিক করুন বা নির্দিষ্ট গ্রুপে শেয়ার করুন — আর প্রিয়, ব্যবহৃত ও পরবর্তী ব্যবহার চিহ্নিত করুন।"
              : "Only your own thoughts appear here. Keep them private, publish publicly, or post to a specific group — and organize with Favorite, Used, and Next Use."}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <MyThoughtsWorkspace
          locale={locale}
          categories={categories}
          initialThoughts={serialized}
          initialPagination={pagination}
          initialGroups={groupSummaries}
          initialDraft={draft ?? ""}
        />
      </main>
    </div>
  );
}
