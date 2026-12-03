import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { MyThoughtsWorkspace } from "@/components/user/MyThoughtsWorkspace";
import { listCategories } from "@/features/admin/service";
import { listUserThoughts } from "@/features/thoughts/service";
import { isSupportedLocale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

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
  const [categories, thoughts] = await Promise.all([
    listCategories({ activeOnly: true }),
    listUserThoughts(user.id),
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

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <section className="bg-[#6e6a65] px-6 py-10 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            Personal Library · @{user.username}
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">My Thoughts</h1>
          <p className="mt-1 text-sm text-white/80">
            Capture thoughts quickly. Everything starts private and preserves your original words.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <MyThoughtsWorkspace
          categories={categories}
          initialThoughts={serialized}
          initialDraft={draft ?? ""}
        />
      </main>
    </div>
  );
}
