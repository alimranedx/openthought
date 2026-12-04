"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { VoiceDictationButton } from "@/components/ui/VoiceDictationButton";
import {
  appendSpokenText,
  resolveSpeechLocale,
  type SpeechLocale,
} from "@/lib/admin-utils";
import { formatUtcDate } from "@/lib/format-date";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export interface CategoryOption {
  id: string;
  slug: string;
  icon: string;
  nameEn: string;
  nameBn: string;
  isActive: boolean;
  _count: { thoughts: number };
}

export interface AdminThoughtItem {
  id: string;
  publicId: string;
  title: string | null;
  content: string;
  language: "en" | "bn" | "banglish" | "mixed";
  thoughtType:
    | "thought"
    | "feeling"
    | "advice"
    | "quote"
    | "observation"
    | "caption"
    | "lesson";
  visibility: "public" | "private" | "unlisted" | "group";
  moderationStatus: "none" | "pending" | "approved" | "rejected" | "flagged";
  attribution: string | null;
  createdAt: string;
  author?: { id: string; displayName: string; username: string } | null;
  categories: {
    category: {
      id: string;
      slug: string;
      icon: string;
      nameEn: string;
      nameBn: string;
    };
  }[];
  tags: { tag: { id: string; slug: string; name: string } }[];
}

export interface AdminPagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

interface AdminThoughtsManagerProps {
  categories: CategoryOption[];
  initialThoughts: AdminThoughtItem[];
  initialPagination?: AdminPagination;
  initialFilterCategoryId?: string;
  initialModerationStatus?: string;
  defaultVoiceLocale?: SpeechLocale;
}

/**
 * Full Thought CRUD & Moderation workspace with bilingual English & Bangla voice dictation.
 */
export function AdminThoughtsManager({
  categories,
  initialThoughts,
  initialPagination,
  initialFilterCategoryId = "",
  initialModerationStatus = "",
  defaultVoiceLocale = "en-US",
}: AdminThoughtsManagerProps) {
  const router = useRouter();
  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);

  const [thoughts, setThoughts] = useState<AdminThoughtItem[]>(initialThoughts);
  const [pagination, setPagination] = useState<AdminPagination>(
    initialPagination ?? {
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      totalCount: initialThoughts.length,
      totalPages: 1,
    }
  );

  // Filters
  const [filterCategoryId, setFilterCategoryId] = useState(initialFilterCategoryId);
  const [filterVisibility, setFilterVisibility] = useState("");
  const [filterModeration, setFilterModeration] = useState(initialModerationStatus);
  const [searchQuery, setSearchQuery] = useState("");

  // Create / Edit Form state
  const [editingThoughtId, setEditingThoughtId] = useState<string | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialFilterCategoryId
      ? [initialFilterCategoryId]
      : activeCategories[0]
        ? [activeCategories[0].id]
        : []
  );
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState<"en" | "bn" | "banglish" | "mixed">("en");
  const [thoughtType, setThoughtType] = useState<AdminThoughtItem["thoughtType"]>("thought");
  const [visibility, setVisibility] = useState<AdminThoughtItem["visibility"]>("public");
  const [moderationStatus, setModerationStatus] =
    useState<AdminThoughtItem["moderationStatus"]>("approved");
  const [attribution, setAttribution] = useState("");
  const [tagsText, setTagsText] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 5
          ? [...prev, id]
          : prev
    );
  }

  function resetForm() {
    setEditingThoughtId(null);
    setTitle("");
    setContent("");
    setLanguage("en");
    setThoughtType("thought");
    setVisibility("public");
    setModerationStatus("approved");
    setAttribution("");
    setTagsText("");
    setSelectedCategoryIds(
      filterCategoryId
        ? [filterCategoryId]
        : activeCategories[0]
          ? [activeCategories[0].id]
          : []
    );
  }

  function startEditing(item: AdminThoughtItem) {
    setEditingThoughtId(item.id);
    setTitle(item.title ?? "");
    setContent(item.content);
    setLanguage(item.language);
    setThoughtType(item.thoughtType);
    setVisibility(item.visibility);
    setModerationStatus(item.moderationStatus);
    setAttribution(item.attribution ?? "");
    setTagsText(item.tags.map((t) => t.tag.name).join(", "));
    setSelectedCategoryIds(item.categories.map((c) => c.category.id));
    setError(null);
    setSuccessMsg(null);
  }

  async function refreshThoughts(overrides?: {
    categoryId?: string;
    visibility?: string;
    moderationStatus?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const nextCategory =
      overrides?.categoryId !== undefined ? overrides.categoryId : filterCategoryId;
    const nextVisibility =
      overrides?.visibility !== undefined ? overrides.visibility : filterVisibility;
    const nextModeration =
      overrides?.moderationStatus !== undefined ? overrides.moderationStatus : filterModeration;
    const nextSearch = overrides?.search !== undefined ? overrides.search : searchQuery;
    const nextPage = overrides?.page !== undefined ? overrides.page : pagination.page;
    const nextPageSize =
      overrides?.pageSize !== undefined ? overrides.pageSize : pagination.pageSize;

    const params = new URLSearchParams();
    if (nextCategory) params.set("categoryId", nextCategory);
    if (nextVisibility) params.set("visibility", nextVisibility);
    if (nextModeration) params.set("moderationStatus", nextModeration);
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    params.set("page", String(nextPage));
    params.set("perPage", String(nextPageSize));

    const res = await fetch(`/api/v1/admin/thoughts?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        thoughts: AdminThoughtItem[];
        pagination?: AdminPagination;
      };
      setThoughts(data.thoughts);
      if (data.pagination) setPagination(data.pagination);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (selectedCategoryIds.length === 0) {
      setError("Please select at least one category.");
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const endpoint = editingThoughtId
        ? `/api/v1/admin/thoughts/${editingThoughtId}`
        : "/api/v1/admin/thoughts";
      const method = editingThoughtId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || null,
          content,
          language,
          thoughtType,
          visibility,
          ...(editingThoughtId ? { moderationStatus } : {}),
          attribution: attribution.trim() || null,
          categoryIds: selectedCategoryIds,
          tags,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save thought.");
        return;
      }

      const wasEdit = Boolean(editingThoughtId);
      resetForm();
      setSuccessMsg(
        wasEdit
          ? "Thought updated (revision preserved if content changed)."
          : visibility === "public"
            ? "Thought published to the selected categories!"
            : "Thought saved privately."
      );
      await refreshThoughts({ page: wasEdit ? pagination.page : 1 });
      router.refresh();
    } catch {
      setError("Network error while saving thought.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStatus(
    item: AdminThoughtItem,
    nextVisibility: AdminThoughtItem["visibility"],
    nextModeration: AdminThoughtItem["moderationStatus"]
  ) {
    const res = await fetch(`/api/v1/admin/thoughts/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visibility: nextVisibility,
        moderationStatus: nextModeration,
      }),
    });

    if (res.ok) {
      await refreshThoughts();
      router.refresh();
    }
  }

  async function handleDelete(item: AdminThoughtItem) {
    const res = await fetch(`/api/v1/admin/thoughts/${item.id}`, {
      method: "DELETE",
    });
    setConfirmDeleteId(null);
    if (res.ok) {
      if (editingThoughtId === item.id) {
        resetForm();
      }
      await refreshThoughts();
      router.refresh();
    }
  }

  const preferredSpeechLocale = resolveSpeechLocale(language, defaultVoiceLocale);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Create / Edit Thought Form with Bilingual Voice Input */}
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {editingThoughtId ? "Edit Thought" : "Add Thought by Category"}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Type or dictate with voice in English &amp; বাংলা. Select 1–5 categories.
            </p>
          </div>
          {editingThoughtId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-border px-2.5 py-1 text-xs text-muted hover:bg-subtle hover:text-foreground"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              {successMsg}
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-muted">
              Categories ({selectedCategoryIds.length}/5 selected)
            </span>
            <div className="mt-1.5 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-border bg-background p-2.5">
              {activeCategories.map((cat) => {
                const selected = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-surface text-foreground hover:bg-subtle"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="thought-lang" className="block text-xs font-medium text-muted">
                Language
              </label>
              <select
                id="thought-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as typeof language)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="en">English (en)</option>
                <option value="bn">Bangla (bn)</option>
                <option value="banglish">Banglish</option>
                <option value="mixed">Mixed (en + bn)</option>
              </select>
            </div>

            <div>
              <label htmlFor="thought-type" className="block text-xs font-medium text-muted">
                Thought Type
              </label>
              <select
                id="thought-type"
                value={thoughtType}
                onChange={(e) => setThoughtType(e.target.value as typeof thoughtType)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="thought">Thought</option>
                <option value="feeling">Feeling</option>
                <option value="advice">Advice</option>
                <option value="quote">Quote</option>
                <option value="observation">Observation</option>
                <option value="caption">Caption</option>
                <option value="lesson">Lesson</option>
              </select>
            </div>
          </div>

          {/* Title + Bilingual Voice Dictation */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="thought-title" className="block text-xs font-medium text-muted">
                Title (optional)
              </label>
              <VoiceDictationButton
                key={`title-voice-${preferredSpeechLocale}`}
                locale={preferredSpeechLocale}
                allowLanguageToggle
                compact
                onTranscript={(text) => setTitle((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <input
              id="thought-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short heading or leave blank"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          {/* Content + Bilingual Voice Dictation */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="thought-content" className="block text-xs font-medium text-muted">
                Thought Content (English / বাংলা / Banglish)
              </label>
              <VoiceDictationButton
                key={`content-voice-${preferredSpeechLocale}`}
                locale={preferredSpeechLocale}
                allowLanguageToggle
                onTranscript={(text) => setContent((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <textarea
              id="thought-content"
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write or speak the thought here..."
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="thought-visibility" className="block text-xs font-medium text-muted">
                Visibility
              </label>
              <select
                id="thought-visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="public">Public (Published)</option>
                <option value="private">Private (Draft)</option>
                <option value="unlisted">Unlisted</option>
              </select>
            </div>

            {editingThoughtId ? (
              <div>
                <label htmlFor="thought-mod" className="block text-xs font-medium text-muted">
                  Moderation Status
                </label>
                <select
                  id="thought-mod"
                  value={moderationStatus}
                  onChange={(e) =>
                    setModerationStatus(e.target.value as typeof moderationStatus)
                  }
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending Review</option>
                  <option value="rejected">Rejected</option>
                  <option value="none">None</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="thought-attribution" className="block text-xs font-medium text-muted">
                  Attribution (optional)
                </label>
                <input
                  id="thought-attribution"
                  type="text"
                  value={attribution}
                  onChange={(e) => setAttribution(e.target.value)}
                  placeholder="Author / Book / Film"
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>
            )}
          </div>

          {editingThoughtId && (
            <div>
              <label htmlFor="thought-attribution-edit" className="block text-xs font-medium text-muted">
                Attribution (optional)
              </label>
              <input
                id="thought-attribution-edit"
                type="text"
                value={attribution}
                onChange={(e) => setAttribution(e.target.value)}
                placeholder="Author / Book / Film"
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          )}

          <div>
            <label htmlFor="thought-tags" className="block text-xs font-medium text-muted">
              Tags (comma-separated, optional)
            </label>
            <input
              id="thought-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="patience, reflection, morning"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting
              ? editingThoughtId
                ? "Updating..."
                : "Saving..."
              : editingThoughtId
                ? "Update Thought"
                : "Save Thought"}
          </button>
        </form>
      </section>

      {/* Filterable, Paginated Thought List */}
      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface p-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              aria-label="Filter by category"
              value={filterCategoryId}
              onChange={(e) => {
                const nextId = e.target.value;
                setFilterCategoryId(nextId);
                void refreshThoughts({ categoryId: nextId, page: 1 });
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.nameEn} ({cat._count.thoughts})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by visibility"
              value={filterVisibility}
              onChange={(e) => {
                const nextVis = e.target.value;
                setFilterVisibility(nextVis);
                void refreshThoughts({ visibility: nextVis, page: 1 });
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            >
              <option value="">All Visibilities</option>
              <option value="public">Public</option>
              <option value="private">Private</option>
              <option value="unlisted">Unlisted</option>
            </select>

            <select
              aria-label="Filter by moderation status"
              value={filterModeration}
              onChange={(e) => {
                const nextMod = e.target.value;
                setFilterModeration(nextMod);
                void refreshThoughts({ moderationStatus: nextMod, page: 1 });
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            >
              <option value="">All Moderation States</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="none">Draft / None</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void refreshThoughts({ search: searchQuery, page: 1 });
                }
              }}
              placeholder="Search thoughts, authors, or categories..."
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => void refreshThoughts({ search: searchQuery, page: 1 })}
              className="rounded-lg bg-[#6e6a65] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Filter
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {thoughts.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
              No thoughts match this filter yet.
            </div>
          ) : (
            thoughts.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border bg-surface p-5 shadow-2xs transition-colors ${
                  editingThoughtId === item.id
                    ? "border-accent bg-accent-soft/20"
                    : "border-border"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    {item.title && (
                      <h3 className="font-semibold text-foreground">{item.title}</h3>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          item.visibility === "public" && item.moderationStatus === "approved"
                            ? "bg-accent-soft text-accent"
                            : item.moderationStatus === "pending"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-subtle text-muted"
                        }`}
                      >
                        {item.visibility} · {item.moderationStatus}
                      </span>
                      <span className="rounded-full bg-subtle px-2 py-0.5 text-muted">
                        {item.language}
                      </span>
                      <span className="rounded-full bg-subtle px-2 py-0.5 text-muted">
                        {item.thoughtType}
                      </span>
                      <span className="text-muted">
                        by {item.author?.displayName ?? "Editorial"} · {formatUtcDate(item.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.moderationStatus === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(item, "public", "approved")}
                          className="rounded-lg bg-accent px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                        >
                          Approve &amp; Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(item, "private", "rejected")}
                          className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted hover:bg-subtle"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          item.visibility === "public"
                            ? void handleQuickStatus(item, "private", "none")
                            : void handleQuickStatus(item, "public", "approved")
                        }
                        className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-subtle"
                      >
                        {item.visibility === "public" ? "Make Private" : "Publish Public"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-accent hover:bg-accent-soft"
                    >
                      Edit
                    </button>

                    {confirmDeleteId === item.id ? (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          className="rounded-lg bg-red-600 px-2 py-1 font-medium text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 text-muted hover:text-foreground"
                        >
                          No
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {item.content}
                </p>

                {item.attribution && (
                  <p className="mt-2 text-xs italic text-muted">— {item.attribution}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.categories.map(({ category }) => (
                    <span
                      key={category.id}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-foreground"
                    >
                      <span>{category.icon}</span>
                      <span>{category.nameEn}</span>
                    </span>
                  ))}
                  {item.tags.map(({ tag }) => (
                    <span key={tag.id} className="text-xs text-muted">
                      #{tag.name}
                    </span>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>

        <PaginationBar
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          onPageChange={(nextPage) => void refreshThoughts({ page: nextPage })}
          onPageSizeChange={(nextSize) =>
            void refreshThoughts({ page: 1, pageSize: nextSize })
          }
        />
      </section>
    </div>
  );
}
