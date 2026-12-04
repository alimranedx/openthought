"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CategoryMultiSelect } from "@/components/thought/CategoryMultiSelect";
import { DateRangeInput } from "@/components/thought/DateRangeInput";
import { PaginationBar } from "@/components/thought/PaginationBar";
import type { Locale } from "@/i18n";
import { formatUtcDate } from "@/lib/format-date";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export interface UserCategoryOption {
  id: string;
  slug: string;
  icon: string;
  nameEn: string;
  nameBn: string;
  _count?: {
    thoughts: number;
  };
}

export interface UserThoughtRecord {
  id: string;
  publicId: string;
  title: string | null;
  content: string;
  language: "en" | "bn" | "banglish" | "mixed";
  thoughtType: "thought" | "feeling" | "advice" | "quote" | "observation" | "caption" | "lesson";
  visibility: "private" | "unlisted" | "public";
  moderationStatus: string;
  attribution: string | null;
  updatedAt: string;
  categories: { category: UserCategoryOption }[];
  versions: { id: string; versionNum: number; source: string; createdAt: string }[];
}

export interface WorkspacePagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

interface MyThoughtsWorkspaceProps {
  locale?: Locale;
  categories: UserCategoryOption[];
  initialThoughts: UserThoughtRecord[];
  initialPagination?: WorkspacePagination;
  initialDraft?: string;
}

export function MyThoughtsWorkspace({
  locale = "en",
  categories,
  initialThoughts,
  initialPagination,
  initialDraft = "",
}: MyThoughtsWorkspaceProps) {
  const router = useRouter();
  const [thoughts, setThoughts] = useState<UserThoughtRecord[]>(initialThoughts);
  const [pagination, setPagination] = useState<WorkspacePagination>(
    initialPagination ?? {
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      totalCount: initialThoughts.length,
      totalPages: 1,
    }
  );
  const [statusFilter, setStatusFilter] = useState<"" | "private" | "pending" | "public">("");
  const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [searchText, setSearchText] = useState("");

  // Capture composer state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState(initialDraft);
  const [language, setLanguage] = useState<"en" | "bn" | "banglish" | "mixed">("en");
  const [thoughtType, setThoughtType] = useState<UserThoughtRecord["thoughtType"]>("thought");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [attribution, setAttribution] = useState("");
  const [submitForPublicReview, setSubmitForPublicReview] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshThoughts(overrides?: {
    status?: "" | "private" | "pending" | "public";
    categoryIds?: string[];
    from?: string;
    to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const nextStatus = overrides?.status !== undefined ? overrides.status : statusFilter;
    const nextCategories =
      overrides?.categoryIds !== undefined ? overrides.categoryIds : categoryFilters;
    const nextFrom = overrides?.from !== undefined ? overrides.from : dateRange.from;
    const nextTo = overrides?.to !== undefined ? overrides.to : dateRange.to;
    const nextSearch = overrides?.search !== undefined ? overrides.search : searchText;
    const nextPage = overrides?.page !== undefined ? overrides.page : pagination.page;
    const nextPageSize =
      overrides?.pageSize !== undefined ? overrides.pageSize : pagination.pageSize;

    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextCategories.length > 0) params.set("categoryIds", nextCategories.join(","));
    if (nextFrom) params.set("from", nextFrom);
    if (nextTo) params.set("to", nextTo);
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    params.set("page", String(nextPage));
    params.set("perPage", String(nextPageSize));

    const res = await fetch(`/api/v1/thoughts?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        thoughts: UserThoughtRecord[];
        pagination?: WorkspacePagination;
      };
      setThoughts(data.thoughts);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    }
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);

    try {
      const res = await fetch("/api/v1/thoughts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || null,
          content,
          language,
          thoughtType,
          attribution: attribution.trim() || null,
          categoryIds: selectedCategoryIds,
          submitForPublicReview,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save thought.");
        return;
      }

      setTitle("");
      setContent("");
      setAttribution("");
      setSelectedCategoryIds([]);
      setSubmitForPublicReview(false);
      setNotice(
        submitForPublicReview
          ? "Saved privately and submitted for public moderation review."
          : "Saved privately to your personal library."
      );
      await refreshThoughts({ page: 1 });
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(item: UserThoughtRecord) {
    setEditingId(item.id);
    setEditTitle(item.title ?? "");
    setEditContent(item.content);
  }

  async function handleSaveEdit(thoughtId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/thoughts/${thoughtId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim() || null,
          content: editContent,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        setNotice("Saved new revision while preserving original version.");
        await refreshThoughts();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(thoughtId: string) {
    const res = await fetch(`/api/v1/thoughts/${thoughtId}`, { method: "DELETE" });
    if (res.ok) {
      await refreshThoughts({ page: 1 });
      router.refresh();
    }
  }

  return (
    <div className="space-y-10">
      {/* Capture Composer */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Private Capture · ব্যক্তিগত সংগ্রহ
            </p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">What&apos;s on your mind?</h2>
          </div>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            Private by default
          </span>
        </div>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional title..."
            className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground outline-none focus:border-accent"
          />

          <textarea
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write an unfinished sentence, feeling, lesson, or observation in English, বাংলা, or Banglish..."
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none focus:border-accent"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as typeof language)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="en">English (en)</option>
              <option value="bn">বাংলা (bn)</option>
              <option value="banglish">Banglish</option>
              <option value="mixed">Mixed (en + bn)</option>
            </select>

            <select
              aria-label="Thought type"
              value={thoughtType}
              onChange={(e) => setThoughtType(e.target.value as typeof thoughtType)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="thought">Thought</option>
              <option value="feeling">Feeling</option>
              <option value="advice">Advice</option>
              <option value="quote">Quote</option>
              <option value="observation">Observation</option>
              <option value="caption">Caption</option>
              <option value="lesson">Lesson</option>
            </select>

            <input
              type="text"
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              placeholder="Attribution (optional)"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <span className="text-xs font-medium text-muted">
              Optional categories ({selectedCategoryIds.length}/5)
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      selected
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-background text-foreground hover:bg-subtle"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={submitForPublicReview}
                onChange={(e) => setSubmitForPublicReview(e.target.checked)}
              />
              Also submit for public moderation review
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--btn-editorial)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Thought"}
            </button>
          </div>
        </form>
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "", label: "All" },
              { key: "private", label: "Private" },
              { key: "pending", label: "Pending Review" },
              { key: "public", label: "Public" },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  const next = tab.key as typeof statusFilter;
                  setStatusFilter(next);
                  void refreshThoughts({ status: next, page: 1 });
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? "bg-[var(--btn-editorial)] text-white"
                    : "border border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void refreshThoughts({ search: searchText, page: 1 });
                }
              }}
              placeholder="Search related thoughts..."
              className="min-h-[38px] flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground outline-none focus:border-accent"
            />

            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <DateRangeInput
                from={dateRange.from}
                to={dateRange.to}
                locale={locale}
                onChange={setDateRange}
                onApply={(nextRange) =>
                  void refreshThoughts({
                    from: nextRange.from,
                    to: nextRange.to,
                    page: 1,
                  })
                }
              />

              <CategoryMultiSelect
                categories={categories}
                selectedValues={categoryFilters}
                valueKey="id"
                locale={locale}
                onChange={setCategoryFilters}
                onApply={(nextIds) =>
                  void refreshThoughts({
                    categoryIds: nextIds,
                    page: 1,
                  })
                }
              />

              <button
                type="button"
                onClick={() => void refreshThoughts({ page: 1 })}
                className="min-h-[38px] rounded-lg bg-[var(--btn-editorial)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                Search ›
              </button>

              {(categoryFilters.length > 0 || dateRange.from || dateRange.to || searchText.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilters([]);
                    setDateRange({ from: "", to: "" });
                    setSearchText("");
                    void refreshThoughts({
                      categoryIds: [],
                      from: "",
                      to: "",
                      search: "",
                      page: 1,
                    });
                  }}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Editorial Thought List */}
        {thoughts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
            Your library is empty for this filter. Capture your first thought above.
          </div>
        ) : (
          <div>
            {thoughts.map((item) => {
              const primaryCategory = item.categories[0]?.category;
              const monogramLetter = (
                primaryCategory?.nameEn ||
                item.title ||
                item.content
              )
                .trim()
                .charAt(0)
                .toUpperCase();

              return (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-5 border-b border-border py-7 md:grid-cols-[110px_1fr_150px] md:items-start"
                >
                  <div className="flex h-24 w-24 flex-col items-center justify-center rounded-sm bg-[#efede9] px-2 text-center dark:bg-[#25221e]">
                    <span className="text-3xl font-semibold text-foreground">{monogramLetter}</span>
                    <span className="mt-1 line-clamp-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {primaryCategory?.nameEn ?? item.thoughtType}
                    </span>
                  </div>

                  <div>
                    {editingId === item.id ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Optional title"
                          className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm"
                        />
                        <textarea
                          rows={4}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleSaveEdit(item.id)}
                            className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white"
                          >
                            Save New Revision
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-md border border-border px-3 py-1.5 text-xs text-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {item.title && (
                          <h3 className="text-xl font-semibold text-foreground">{item.title}</h3>
                        )}
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                          {item.content}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {item.categories.map(({ category }) => (
                            <span
                              key={category.id}
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted"
                            >
                              {category.icon} {category.nameEn}
                            </span>
                          ))}
                          <span className="text-[11px] text-muted">
                            · v{item.versions[0]?.versionNum ?? 1}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-2 text-xs md:items-end">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        item.visibility === "public"
                          ? "bg-accent-soft text-accent"
                          : item.moderationStatus === "pending"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            : "bg-subtle text-muted"
                      }`}
                    >
                      {item.visibility === "public"
                        ? "Public"
                        : item.moderationStatus === "pending"
                          ? "Awaiting Review"
                          : "Private"}
                    </span>
                    <time className="text-[11px] text-muted">
                      {formatUtcDate(item.updatedAt)}
                    </time>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="text-xs font-medium text-foreground underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="text-xs text-red-600 hover:underline dark:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <PaginationBar
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          locale={locale}
          onPageChange={(nextPage) => void refreshThoughts({ page: nextPage })}
          onPageSizeChange={(nextSize) =>
            void refreshThoughts({ page: 1, pageSize: nextSize })
          }
        />
      </section>
    </div>
  );
}
