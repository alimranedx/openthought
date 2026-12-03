"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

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
  thoughtType: string;
  visibility: "public" | "private" | "unlisted";
  moderationStatus: string;
  attribution: string | null;
  createdAt: string;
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

interface AdminThoughtsManagerProps {
  categories: CategoryOption[];
  initialThoughts: AdminThoughtItem[];
  initialFilterCategoryId?: string;
}

export function AdminThoughtsManager({
  categories,
  initialThoughts,
  initialFilterCategoryId = "",
}: AdminThoughtsManagerProps) {
  const router = useRouter();
  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);

  const [thoughts, setThoughts] = useState<AdminThoughtItem[]>(initialThoughts);
  const [filterCategoryId, setFilterCategoryId] = useState(initialFilterCategoryId);
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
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
  const [thoughtType, setThoughtType] = useState<
    "thought" | "feeling" | "advice" | "quote" | "observation" | "caption" | "lesson"
  >("thought");
  const [visibility, setVisibility] = useState<"public" | "private" | "unlisted">("public");
  const [attribution, setAttribution] = useState("");
  const [tagsText, setTagsText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function refreshThoughts(nextCategoryId = filterCategoryId, nextSearch = searchQuery) {
    const params = new URLSearchParams();
    if (nextCategoryId) params.set("categoryId", nextCategoryId);
    if (nextSearch.trim()) params.set("q", nextSearch.trim());

    const res = await fetch(`/api/v1/admin/thoughts?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { thoughts: AdminThoughtItem[] };
      setThoughts(data.thoughts);
    }
  }

  async function handleCreateThought(e: FormEvent) {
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

      const res = await fetch("/api/v1/admin/thoughts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || null,
          content,
          language,
          thoughtType,
          visibility,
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

      setTitle("");
      setContent("");
      setAttribution("");
      setTagsText("");
      setSuccessMsg(
        visibility === "public"
          ? "Thought published to the selected categories!"
          : "Thought saved privately."
      );
      await refreshThoughts();
      router.refresh();
    } catch {
      setError("Network error while saving thought.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleVisibility(item: AdminThoughtItem) {
    const nextVisibility = item.visibility === "public" ? "private" : "public";
    const nextModeration = nextVisibility === "public" ? "approved" : "none";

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
    if (res.ok) {
      await refreshThoughts();
      router.refresh();
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
        <h2 className="text-lg font-semibold text-foreground">Add Thought by Category</h2>
        <p className="mt-1 text-xs text-muted">
          Categories below are loaded dynamically from MySQL. Select 1–5 categories.
        </p>

        <form onSubmit={handleCreateThought} className="mt-5 space-y-4">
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
            <span className="block text-sm font-medium text-foreground">
              Categories ({selectedCategoryIds.length} selected)
            </span>
            <div className="mt-2 flex max-h-52 flex-wrap gap-2 overflow-y-auto rounded-xl border border-border bg-background p-3">
              {activeCategories.map((cat) => {
                const selected = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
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

          <div>
            <label htmlFor="thought-title" className="block text-sm font-medium text-foreground">
              Title (optional)
            </label>
            <input
              id="thought-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short heading or leave blank"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="thought-content" className="block text-sm font-medium text-foreground">
              Thought Content (English / বাংলা / Banglish)
            </label>
            <textarea
              id="thought-content"
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the thought here..."
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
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
          </div>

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
            {submitting ? "Saving..." : "Save Thought"}
          </button>
        </form>
      </section>

      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
          <select
            aria-label="Filter by category"
            value={filterCategoryId}
            onChange={(e) => {
              const nextId = e.target.value;
              setFilterCategoryId(nextId);
              void refreshThoughts(nextId, searchQuery);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {cat.nameEn} ({cat._count.thoughts})
              </option>
            ))}
          </select>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void refreshThoughts(filterCategoryId, searchQuery);
              }
            }}
            placeholder="Search thoughts..."
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
          />

          <button
            type="button"
            onClick={() => void refreshThoughts(filterCategoryId, searchQuery)}
            className="rounded-lg border border-border bg-subtle px-3 py-2 text-sm font-medium text-foreground hover:opacity-80"
          >
            Filter
          </button>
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
                className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    {item.title && (
                      <h3 className="font-semibold text-foreground">{item.title}</h3>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          item.visibility === "public"
                            ? "bg-accent-soft text-accent"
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
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(item)}
                      className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-subtle"
                    >
                      {item.visibility === "public" ? "Make Private" : "Publish Public"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Delete
                    </button>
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
      </section>
    </div>
  );
}
