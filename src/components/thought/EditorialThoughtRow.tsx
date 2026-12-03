import Link from "next/link";
import type { Locale } from "@/i18n";
import { formatUtcDate } from "@/lib/format-date";

export interface EditorialThoughtSummary {
  id: string;
  publicId: string;
  title: string | null;
  content: string;
  language: string;
  thoughtType: string;
  attribution: string | null;
  likesCount: number;
  savesCount: number;
  publishedAt: Date | string | null;
  createdAt: Date | string;
  author?: {
    displayName: string;
    isProfilePublic: boolean;
  } | null;
  categories: {
    category: {
      id: string;
      slug: string;
      icon: string;
      nameEn: string;
      nameBn: string;
    };
  }[];
}

interface EditorialThoughtRowProps {
  thought: EditorialThoughtSummary;
  locale?: Locale;
}

export function EditorialThoughtRow({ thought, locale = "en" }: EditorialThoughtRowProps) {
  const primaryCategory = thought.categories[0]?.category;
  const monogramSource = primaryCategory
    ? locale === "bn"
      ? primaryCategory.nameBn
      : primaryCategory.nameEn
    : thought.title || thought.content;

  const monogramLetter = monogramSource.trim().charAt(0).toUpperCase() || "O";
  const categoryLabel = primaryCategory
    ? locale === "bn"
      ? primaryCategory.nameBn
      : primaryCategory.nameEn
    : thought.thoughtType;

  const authorLabel = thought.attribution
    ? thought.attribution
    : thought.author?.isProfilePublic
      ? thought.author.displayName
      : "OpenThought";

  const displayDate = thought.publishedAt ?? thought.createdAt;
  const formattedDate = formatUtcDate(displayDate);
  const thoughtHref =
    locale === "bn" ? `/thoughts/${thought.publicId}?lang=bn` : `/thoughts/${thought.publicId}`;

  const headline =
    thought.title?.trim() ||
    (thought.content.length > 72 ? `${thought.content.slice(0, 72)}…` : thought.content);

  return (
    <article className="group grid grid-cols-1 gap-5 border-b border-border py-8 md:grid-cols-[120px_1fr_140px] md:items-start">
      {/* Left monogram tile */}
      <Link
        href={thoughtHref}
        className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-sm bg-[#efede9] px-2 text-center transition-colors group-hover:bg-[#e6e3dd] dark:bg-[#25221e] dark:group-hover:bg-[#2f2b26] sm:h-28 sm:w-28"
      >
        <span className="text-4xl font-semibold tracking-tight text-foreground">
          {monogramLetter}
        </span>
        <span className="mt-1 line-clamp-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
          {categoryLabel}
        </span>
      </Link>

      {/* Center editorial title + excerpt */}
      <div className="min-w-0">
        <Link href={thoughtHref} className="block">
          <h3 className="text-xl font-semibold leading-snug tracking-tight text-foreground group-hover:text-accent sm:text-2xl">
            {headline}
          </h3>
          <p className="mt-2.5 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-muted sm:text-[15px]">
            {thought.content}
          </p>
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {thought.categories.map(({ category }) => (
            <Link
              key={category.id}
              href={`/?category=${category.slug}${locale === "bn" ? "&lang=bn" : ""}`}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted hover:bg-subtle hover:text-foreground"
            >
              <span>{category.icon}</span>
              <span>{locale === "bn" ? category.nameBn : category.nameEn}</span>
            </Link>
          ))}
          <span className="text-[11px] uppercase tracking-wider text-muted">
            · {thought.language}
          </span>
        </div>
      </div>

      {/* Right editorial metadata */}
      <div className="flex flex-row items-center justify-between gap-2 text-xs text-muted md:flex-col md:items-end md:text-right">
        <div>
          <p className="font-medium text-foreground/80">By {authorLabel}</p>
          <p className="mt-0.5 text-[11px]">{formattedDate}</p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span>♥ {thought.likesCount}</span>
          <span>🔖 {thought.savesCount}</span>
        </div>
      </div>
    </article>
  );
}
