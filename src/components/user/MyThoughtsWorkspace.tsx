"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CategoryMultiSelect } from "@/components/thought/CategoryMultiSelect";
import { DateRangeInput } from "@/components/thought/DateRangeInput";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { VoiceDictationButton } from "@/components/ui/VoiceDictationButton";
import type { Locale } from "@/i18n";
import { appendSpokenText, resolveSpeechLocale } from "@/lib/admin-utils";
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

export interface UserGroupOption {
  id: string;
  slug: string;
  name: string;
  inviteCode: string;
}

export type ThoughtUsageStatusValue = "unused" | "next_use" | "used" | "revisit";

export interface UserThoughtRecord {
  id: string;
  publicId: string;
  title: string | null;
  content: string;
  language: "en" | "bn" | "banglish" | "mixed";
  thoughtType: "thought" | "feeling" | "advice" | "quote" | "observation" | "caption" | "lesson";
  visibility: "private" | "unlisted" | "public" | "group";
  moderationStatus: string;
  isFavorite: boolean;
  usageStatus: ThoughtUsageStatusValue;
  group: { id: string; slug: string; name: string } | null;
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
  initialGroups?: UserGroupOption[];
  initialDraft?: string;
}

const USAGE_STATUS_OPTIONS: {
  value: ThoughtUsageStatusValue;
  labelEn: string;
  labelBn: string;
  activeClass: string;
}[] = [
  {
    value: "unused",
    labelEn: "Unused",
    labelBn: "অব্যবহৃত",
    activeClass: "border-border bg-subtle text-foreground",
  },
  {
    value: "next_use",
    labelEn: "Next Use",
    labelBn: "পরবর্তী ব্যবহার",
    activeClass:
      "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  {
    value: "used",
    labelEn: "Used",
    labelBn: "ব্যবহৃত",
    activeClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  {
    value: "revisit",
    labelEn: "Revisit",
    labelBn: "পুনর্বিবেচনা",
    activeClass:
      "border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300",
  },
];

function getVisibilitySelectValue(item: UserThoughtRecord): string {
  if (item.visibility === "group" && item.group?.id) {
    return `group:${item.group.id}`;
  }
  if (item.visibility === "public" || item.moderationStatus === "pending") {
    return "public";
  }
  return "private";
}

export function MyThoughtsWorkspace({
  locale = "en",
  categories,
  initialThoughts,
  initialPagination,
  initialGroups = [],
  initialDraft = "",
}: MyThoughtsWorkspaceProps) {
  const router = useRouter();
  const isBn = locale === "bn";
  const groups = initialGroups;

  const [thoughts, setThoughts] = useState<UserThoughtRecord[]>(initialThoughts);
  const [pagination, setPagination] = useState<WorkspacePagination>(
    initialPagination ?? {
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      totalCount: initialThoughts.length,
      totalPages: 1,
    }
  );
  const [statusFilter, setStatusFilter] = useState<
    "" | "private" | "pending" | "public" | "group"
  >("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [usageFilter, setUsageFilter] = useState<"" | ThoughtUsageStatusValue>("");
  const [groupFilter, setGroupFilter] = useState("");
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
  const [composerVisibility, setComposerVisibility] = useState<"private" | "public" | "group">(
    "private"
  );
  const [composerGroupId, setComposerGroupId] = useState(groups[0]?.id ?? "");
  const [composerFavorite, setComposerFavorite] = useState(false);
  const [composerUsageStatus, setComposerUsageStatus] =
    useState<ThoughtUsageStatusValue>("unused");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshThoughts(overrides?: {
    status?: "" | "private" | "pending" | "public" | "group";
    favoritesOnly?: boolean;
    usageStatus?: "" | ThoughtUsageStatusValue;
    groupId?: string;
    categoryIds?: string[];
    from?: string;
    to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const nextStatus = overrides?.status !== undefined ? overrides.status : statusFilter;
    const nextFavoritesOnly =
      overrides?.favoritesOnly !== undefined ? overrides.favoritesOnly : favoritesOnly;
    const nextUsageStatus =
      overrides?.usageStatus !== undefined ? overrides.usageStatus : usageFilter;
    const nextGroupId = overrides?.groupId !== undefined ? overrides.groupId : groupFilter;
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
    if (nextFavoritesOnly) params.set("isFavorite", "true");
    if (nextUsageStatus) params.set("usageStatus", nextUsageStatus);
    if (nextGroupId) params.set("groupId", nextGroupId);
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

    if (composerVisibility === "group" && !composerGroupId) {
      setError(
        isBn
          ? "গ্রুপে পোস্ট করতে আগে একটি গ্রুপ নির্বাচন করুন বা গ্রুপ তৈরি করুন।"
          : "Choose a group first, or join/create a group from the Groups tab."
      );
      return;
    }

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
          visibility: composerVisibility,
          groupId: composerVisibility === "group" ? composerGroupId : null,
          isFavorite: composerFavorite,
          usageStatus: composerUsageStatus,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        thought?: UserThoughtRecord;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to save thought.");
        return;
      }

      setTitle("");
      setContent("");
      setAttribution("");
      setSelectedCategoryIds([]);
      setComposerVisibility("private");
      setComposerFavorite(false);
      setComposerUsageStatus("unused");

      const createdVisibility = data.thought?.visibility;
      if (createdVisibility === "public") {
        setNotice(isBn ? "আপনার ভাবনাটি পাবলিক করা হয়েছে।" : "Thought published publicly.");
      } else if (createdVisibility === "group") {
        setNotice(
          isBn
            ? `ভাবনাটি "${data.thought?.group?.name ?? "group"}" গ্রুপে পোস্ট করা হয়েছে।`
            : `Posted to group "${data.thought?.group?.name ?? "group"}".`
        );
      } else if (data.thought?.moderationStatus === "pending") {
        setNotice(
          isBn
            ? "সংরক্ষিত হয়েছে এবং পাবলিক অনুমোদনের জন্য পাঠানো হয়েছে।"
            : "Saved and submitted for public moderation review."
        );
      } else {
        setNotice(
          isBn
            ? "শুধু আপনার জন্য ব্যক্তিগতভাবে সংরক্ষিত হয়েছে।"
            : "Saved privately to your personal thoughts only."
        );
      }

      await refreshThoughts({ page: 1 });
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function patchThoughtField(
    thoughtId: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) {
    setError(null);
    setUpdatingId(thoughtId);
    try {
      const res = await fetch(`/api/v1/thoughts/${thoughtId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update thought.");
        return;
      }
      if (successMsg) setNotice(successMsg);
      await refreshThoughts();
    } finally {
      setUpdatingId(null);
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

  const hasAnyFilter =
    Boolean(statusFilter) ||
    favoritesOnly ||
    Boolean(usageFilter) ||
    Boolean(groupFilter) ||
    categoryFilters.length > 0 ||
    Boolean(dateRange.from) ||
    Boolean(dateRange.to) ||
    Boolean(searchText.trim());

  return (
    <div className="space-y-10">
      {/* Capture Composer */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {isBn
                ? "ব্যক্তিগত সংগ্রহ · শুধু আপনার ভাবনা"
                : "Personal Capture · Your Thoughts Only"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">
              {isBn ? "আপনার মনে কী ঘুরছে?" : "What's on your mind?"}
            </h2>
          </div>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            {isBn ? "ডিফল্টে প্রাইভেট" : "Private by default"}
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
            placeholder={isBn ? "ঐচ্ছিক শিরোনাম..." : "Optional title..."}
            className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground outline-none focus:border-accent"
          />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">
                {isBn ? "ভাবনার লেখা (ভয়েস ইনপুট সমর্থিত)" : "Thought Text (Voice dictation supported)"}
              </span>
              <VoiceDictationButton
                locale={resolveSpeechLocale(
                  language,
                  isBn ? "bn-BD" : "en-US"
                )}
                allowLanguageToggle
                compact
                onTranscript={(spoken) =>
                  setContent((prev) => appendSpokenText(prev, spoken))
                }
              />
            </div>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                isBn
                  ? "ইংরেজি, বাংলা বা বাংলিশে আপনার ভাবনা, অনুভূতি বা শিক্ষা লিখে রাখুন..."
                  : "Write an unfinished sentence, feeling, lesson, or observation in English, বাংলা, or Banglish..."
              }
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none focus:border-accent"
            />
          </div>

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
              placeholder={isBn ? "উৎস / উল্লেখ (ঐচ্ছিক)" : "Attribution (optional)"}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          {/* Visibility + Workflow Controls */}
          <div className="grid gap-4 rounded-xl border border-border bg-background/60 p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                {isBn ? "কে দেখতে পাবে (দৃশ্যমানতা)" : "Visibility"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "private" as const, label: isBn ? "🔒 শুধু আমি (প্রাইভেট)" : "🔒 Private (Only Me)" },
                  { value: "public" as const, label: isBn ? "🌍 পাবলিক" : "🌍 Public" },
                  { value: "group" as const, label: isBn ? "👥 নির্দিষ্ট গ্রুপ" : "👥 Specific Group" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setComposerVisibility(opt.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      composerVisibility === opt.value
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-surface text-foreground hover:bg-subtle"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {composerVisibility === "group" && (
                <div className="pt-1">
                  {groups.length > 0 ? (
                    <select
                      aria-label="Select group to post to"
                      value={composerGroupId}
                      onChange={(e) => setComposerGroupId(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
                    >
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.inviteCode})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-muted">
                      {isBn ? "আপনি এখনো কোনো গ্রুপে যুক্ত হননি। " : "You have not joined a group yet. "}
                      <Link href="/groups" className="font-semibold text-accent underline">
                        {isBn ? "গ্রুপ তৈরি বা যুক্ত হন →" : "Create or join a group →"}
                      </Link>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                {isBn ? "ব্যক্তিগত স্ট্যাটাস ও প্রিয়" : "Workflow Status & Favorite"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setComposerFavorite((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    composerFavorite
                      ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "border-border bg-surface text-foreground hover:bg-subtle"
                  }`}
                >
                  <span>{composerFavorite ? "★" : "☆"}</span>
                  <span>{isBn ? "প্রিয় হিসেবে রাখুন" : "Mark Favorite"}</span>
                </button>

                <select
                  aria-label="Initial usage status"
                  value={composerUsageStatus}
                  onChange={(e) =>
                    setComposerUsageStatus(e.target.value as ThoughtUsageStatusValue)
                  }
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
                >
                  {USAGE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isBn ? opt.labelBn : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-muted">
              {isBn
                ? `ঐচ্ছিক বিভাগ (${selectedCategoryIds.length}/৫)`
                : `Optional categories (${selectedCategoryIds.length}/5)`}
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
                    <span>{isBn ? cat.nameBn : cat.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-xs text-muted">
              {isBn
                ? "আপনার মূল লেখা সংস্করণ আকারে সংরক্ষিত থাকে।"
                : "Original wording is always preserved as a version revision."}
            </span>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--btn-editorial)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving
                ? isBn
                  ? "সংরক্ষণ হচ্ছে..."
                  : "Saving..."
                : composerVisibility === "public"
                  ? isBn
                    ? "পাবলিক ভাবনা সংরক্ষণ"
                    : "Save & Publish"
                  : composerVisibility === "group"
                    ? isBn
                      ? "গ্রুপে পোস্ট করুন"
                      : "Post to Group"
                    : isBn
                      ? "প্রাইভেট ভাবনা সংরক্ষণ"
                      : "Save Private Thought"}
            </button>
          </div>
        </form>
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "", label: isBn ? "সবগুলো" : "All" },
                { key: "private", label: isBn ? "প্রাইভেট" : "Private" },
                { key: "public", label: isBn ? "পাবলিক" : "Public" },
                { key: "group", label: isBn ? "গ্রুপ পোস্ট" : "Group Posts" },
                { key: "pending", label: isBn ? "পর্যালোচনায়" : "Pending Review" },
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !favoritesOnly;
                  setFavoritesOnly(next);
                  void refreshThoughts({ favoritesOnly: next, page: 1 });
                }}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  favoritesOnly
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                <span>{favoritesOnly ? "★" : "☆"}</span>
                <span>{isBn ? "শুধু প্রিয়" : "Favorites"}</span>
              </button>

              <select
                aria-label="Filter by usage status"
                value={usageFilter}
                onChange={(e) => {
                  const next = e.target.value as "" | ThoughtUsageStatusValue;
                  setUsageFilter(next);
                  void refreshThoughts({ usageStatus: next, page: 1 });
                }}
                className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-foreground"
              >
                <option value="">{isBn ? "সব স্ট্যাটাস" : "All Usage Statuses"}</option>
                {USAGE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isBn ? opt.labelBn : opt.labelEn}
                  </option>
                ))}
              </select>

              {groups.length > 0 && (
                <select
                  aria-label="Filter by group"
                  value={groupFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setGroupFilter(next);
                    void refreshThoughts({ groupId: next, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-foreground"
                >
                  <option value="">{isBn ? "সব গ্রুপ" : "All Groups"}</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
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
              placeholder={isBn ? "আপনার ভাবনা খুঁজুন..." : "Search your thoughts..."}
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
                {isBn ? "খুঁজুন ›" : "Search ›"}
              </button>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("");
                    setFavoritesOnly(false);
                    setUsageFilter("");
                    setGroupFilter("");
                    setCategoryFilters([]);
                    setDateRange({ from: "", to: "" });
                    setSearchText("");
                    void refreshThoughts({
                      status: "",
                      favoritesOnly: false,
                      usageStatus: "",
                      groupId: "",
                      categoryIds: [],
                      from: "",
                      to: "",
                      search: "",
                      page: 1,
                    });
                  }}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  {isBn ? "রিসেট" : "Reset"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Editorial Thought List */}
        {thoughts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
            {isBn
              ? "এই ফিল্টারে আপনার কোনো ভাবনা নেই। ওপরে নতুন ভাবনা লিখুন।"
              : "No thoughts match this filter in your personal library. Capture one above."}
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
              const isBusy = updatingId === item.id;

              return (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-5 border-b border-border py-7 md:grid-cols-[110px_1fr_175px] md:items-start"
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
                          className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
                        />
                        <textarea
                          rows={4}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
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
                              {category.icon} {isBn ? category.nameBn : category.nameEn}
                            </span>
                          ))}
                          <span className="text-[11px] text-muted">
                            · v{item.versions[0]?.versionNum ?? 1}
                          </span>
                        </div>

                        {/* Interactive Workflow Bar: Favorite + Used / Next Use / Unused / Revisit */}
                        <div className="mt-4 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void patchThoughtField(item.id, {
                                isFavorite: !item.isFavorite,
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              item.isFavorite
                                ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "border-border bg-surface text-muted hover:text-foreground"
                            }`}
                          >
                            <span>{item.isFavorite ? "★" : "☆"}</span>
                            <span>{item.isFavorite ? "Favorite" : "Favorite"}</span>
                          </button>

                          {USAGE_STATUS_OPTIONS.map((opt) => {
                            const active = item.usageStatus === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void patchThoughtField(item.id, {
                                    usageStatus: opt.value,
                                  })
                                }
                                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                                  active
                                    ? opt.activeClass
                                    : "border-border bg-surface text-muted hover:text-foreground"
                                }`}
                              >
                                {isBn ? opt.labelBn : opt.labelEn}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-2 text-xs md:items-end">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        item.visibility === "public"
                          ? "bg-accent-soft text-accent"
                          : item.visibility === "group"
                            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            : item.moderationStatus === "pending"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                              : "bg-subtle text-muted"
                      }`}
                    >
                      {item.visibility === "public"
                        ? isBn
                          ? "পাবলিক"
                          : "Public"
                        : item.visibility === "group"
                          ? `Group · ${item.group?.name ?? ""}`
                          : item.moderationStatus === "pending"
                            ? isBn
                              ? "পর্যালোচনাধীন"
                              : "Awaiting Review"
                            : isBn
                              ? "প্রাইভেট (শুধু আমি)"
                              : "Private (Only Me)"}
                    </span>

                    <select
                      aria-label={`Change visibility for ${item.title || item.id}`}
                      disabled={isBusy}
                      value={getVisibilitySelectValue(item)}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith("group:")) {
                          const targetGroupId = val.slice("group:".length);
                          void patchThoughtField(
                            item.id,
                            { visibility: "group", groupId: targetGroupId },
                            "Moved thought to selected group."
                          );
                        } else if (val === "public") {
                          void patchThoughtField(
                            item.id,
                            { visibility: "public" },
                            "Updated thought visibility to public."
                          );
                        } else {
                          void patchThoughtField(
                            item.id,
                            { visibility: "private", makePrivate: true },
                            "Thought is now private (only visible to you)."
                          );
                        }
                      }}
                      className="max-w-full rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-foreground"
                    >
                      <option value="private">🔒 Private</option>
                      <option value="public">🌍 Public</option>
                      {groups.map((g) => (
                        <option key={g.id} value={`group:${g.id}`}>
                          👥 Group: {g.name}
                        </option>
                      ))}
                    </select>

                    <time className="text-[11px] text-muted">
                      {formatUtcDate(item.updatedAt)}
                    </time>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="text-xs font-medium text-foreground underline"
                      >
                        {isBn ? "সম্পাদনা" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="text-xs text-red-600 hover:underline dark:text-red-400"
                      >
                        {isBn ? "মুছুন" : "Delete"}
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
