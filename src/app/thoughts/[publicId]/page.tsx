import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { ThoughtInteractions } from "@/components/thought/ThoughtInteractions";
import { listCategories } from "@/features/admin/service";
import { getPublicThoughtByPublicId, listUserCollections } from "@/features/thoughts/service";
import { isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { formatUtcDate } from "@/lib/format-date";

export default async function PublicThoughtDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ publicId }, { lang }] = await Promise.all([params, searchParams]);
  const locale: Locale = isSupportedLocale(lang) ? lang : "en";
  const isBn = locale === "bn";

  const [user, categories, thought] = await Promise.all([
    getAuthenticatedUser(),
    listCategories({ activeOnly: true }),
    getPublicThoughtByPublicId(publicId),
  ]);

  if (!thought) {
    notFound();
  }

  let initialLiked = false;
  let initialSaved = false;
  let collections: { id: string; title: string }[] = [];

  if (user) {
    const prisma = getPrisma();
    const [likeRow, saveRow, userCols] = await Promise.all([
      prisma.thoughtLike.findUnique({
        where: { userId_thoughtId: { userId: user.id, thoughtId: thought.id } },
      }),
      prisma.savedThought.findUnique({
        where: { userId_thoughtId: { userId: user.id, thoughtId: thought.id } },
      }),
      listUserCollections(user.id),
    ]);
    initialLiked = Boolean(likeRow);
    initialSaved = Boolean(saveRow);
    collections = userCols.map((c) => ({ id: c.id, title: c.title }));
  }

  const authorLabel = thought.attribution
    ? thought.attribution
    : thought.author?.isProfilePublic
      ? thought.author.displayName
      : "OpenThought";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} categories={categories} user={user} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <Link
          href={isBn ? "/?lang=bn" : "/"}
          className="text-xs font-medium text-muted hover:text-foreground"
        >
          {isBn ? "← হোমে ফিরে যান" : "← Back to OpenThought"}
        </Link>

        <article className="mt-6 rounded-2xl border border-border bg-surface p-8 shadow-xs sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span className="uppercase tracking-[0.14em]">
              {thought.language} · {thought.thoughtType}
            </span>
            {thought.publishedAt && <time>{formatUtcDate(thought.publishedAt)}</time>}
          </div>

          {thought.title && (
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {thought.title}
            </h1>
          )}

          <p className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-foreground sm:text-lg">
            {thought.content}
          </p>

          <p className="mt-6 text-sm text-muted">By {authorLabel}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {thought.categories.map(({ category }) => (
              <Link
                key={category.id}
                href={`/?category=${category.slug}${isBn ? "&lang=bn" : ""}`}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground hover:bg-subtle"
              >
                <span>{category.icon}</span>
                <span>{isBn ? category.nameBn : category.nameEn}</span>
              </Link>
            ))}
          </div>

          <ThoughtInteractions
            thoughtId={thought.id}
            publicId={thought.publicId}
            initialLikesCount={thought.likesCount}
            initialLiked={initialLiked}
            initialSaved={initialSaved}
            isLoggedIn={Boolean(user)}
            collections={collections}
          />
        </article>
      </main>
    </div>
  );
}
