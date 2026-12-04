"use client";

import { useState, type FormEvent } from "react";
import { CategoryMultiSelect } from "@/components/thought/CategoryMultiSelect";
import { DateRangeInput } from "@/components/thought/DateRangeInput";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { VoiceDictationButton } from "@/components/ui/VoiceDictationButton";
import type {
  UserCategoryOption,
  WorkspacePagination,
} from "@/components/user/MyThoughtsWorkspace";
import type { Locale } from "@/i18n";
import { appendSpokenText, resolveSpeechLocale } from "@/lib/admin-utils";
import { formatUtcDate } from "@/lib/format-date";
import { DEFAULT_PAGE_SIZE } from "@/lib/thought-filters";

export interface GroupMemberSummary {
  role: "owner" | "admin" | "member";
  user: {
    id: string;
    displayName: string;
    username: string;
  };
}

export interface GroupWorkspaceSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  inviteCode: string;
  myRole: "owner" | "admin" | "member";
  members: GroupMemberSummary[];
  _count: {
    members: number;
    thoughts: number;
  };
}

export interface GroupThoughtItem {
  id: string;
  publicId: string;
  title: string | null;
  content: string;
  language: "en" | "bn" | "banglish" | "mixed";
  thoughtType: "thought" | "feeling" | "advice" | "quote" | "observation" | "caption" | "lesson";
  updatedAt: string;
  author: {
    id: string;
    displayName: string;
    username: string;
  } | null;
  categories: { category: UserCategoryOption }[];
}

interface GroupsWorkspaceProps {
  currentUserId: string;
  locale?: Locale;
  categories: UserCategoryOption[];
  initialGroups: GroupWorkspaceSummary[];
  initialSelectedGroupId: string | null;
  initialThoughts: GroupThoughtItem[];
  initialPagination: WorkspacePagination;
}

export function GroupsWorkspace({
  currentUserId,
  locale = "en",
  categories,
  initialGroups,
  initialSelectedGroupId,
  initialThoughts,
  initialPagination,
}: GroupsWorkspaceProps) {
  const isBn = locale === "bn";

  const [groups, setGroups] = useState<GroupWorkspaceSummary[]>(initialGroups);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    initialSelectedGroupId
  );
  const [thoughts, setThoughts] = useState<GroupThoughtItem[]>(initialThoughts);
  const [pagination, setPagination] = useState<WorkspacePagination>(initialPagination);

  // Create & join group forms
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [groupActionLoading, setGroupActionLoading] = useState(false);

  // Group thought filters
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [categoryFilters, setCategoryFilters] = useState<string[]>([]);

  // Composer inside selected group
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState<"en" | "bn" | "banglish" | "mixed">("en");
  const [thoughtType, setThoughtType] =
    useState<GroupThoughtItem["thoughtType"]>("thought");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? null;

  async function refreshGroupList(): Promise<GroupWorkspaceSummary[]> {
    const res = await fetch("/api/v1/groups");
    if (!res.ok) return groups;
    const data = (await res.json()) as { groups: GroupWorkspaceSummary[] };
    setGroups(data.groups);
    return data.groups;
  }

  async function loadGroupThoughts(
    groupId: string,
    overrides?: {
      categoryIds?: string[];
      from?: string;
      to?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    }
  ) {
    const nextCategories =
      overrides?.categoryIds !== undefined ? overrides.categoryIds : categoryFilters;
    const nextFrom = overrides?.from !== undefined ? overrides.from : dateRange.from;
    const nextTo = overrides?.to !== undefined ? overrides.to : dateRange.to;
    const nextSearch = overrides?.search !== undefined ? overrides.search : searchText;
    const nextPage = overrides?.page !== undefined ? overrides.page : pagination.page;
    const nextPageSize =
      overrides?.pageSize !== undefined ? overrides.pageSize : pagination.pageSize;

    const params = new URLSearchParams();
    if (nextCategories.length > 0) params.set("categoryIds", nextCategories.join(","));
    if (nextFrom) params.set("from", nextFrom);
    if (nextTo) params.set("to", nextTo);
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    params.set("page", String(nextPage));
    params.set("perPage", String(nextPageSize));

    const res = await fetch(`/api/v1/groups/${groupId}/thoughts?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        thoughts: GroupThoughtItem[];
        pagination: WorkspacePagination;
      };
      setThoughts(data.thoughts);
      setPagination(data.pagination);
    }
  }

  async function selectGroup(groupId: string) {
    setSelectedGroupId(groupId);
    setError(null);
    setNotice(null);
    await loadGroupThoughts(groupId, { page: 1 });
  }

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setGroupActionLoading(true);
    try {
      const res = await fetch("/api/v1/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroupName,
          description: newGroupDesc.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        group?: GroupWorkspaceSummary;
      };
      if (!res.ok || !data.group) {
        setError(data.error ?? "Could not create group.");
        return;
      }

      setNewGroupName("");
      setNewGroupDesc("");
      const updated = await refreshGroupList();
      setSelectedGroupId(data.group.id);
      if (updated.some((g) => g.id === data.group?.id)) {
        await loadGroupThoughts(data.group.id, { page: 1 });
      }
      setNotice(
        isBn
          ? `"${data.group.name}" গ্রুপ তৈরি হয়েছে। আমন্ত্রণ কোড: ${data.group.inviteCode}`
          : `Created group "${data.group.name}". Share invite code ${data.group.inviteCode}.`
      );
    } finally {
      setGroupActionLoading(false);
    }
  }

  async function handleJoinGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setGroupActionLoading(true);
    try {
      const res = await fetch("/api/v1/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCodeInput }),
      });
      const data = (await res.json()) as {
        error?: string;
        group?: GroupWorkspaceSummary;
      };
      if (!res.ok || !data.group) {
        setError(data.error ?? "Invalid invite code.");
        return;
      }

      setInviteCodeInput("");
      await refreshGroupList();
      setSelectedGroupId(data.group.id);
      await loadGroupThoughts(data.group.id, { page: 1 });
      setNotice(
        isBn
          ? `আপনি "${data.group.name}" গ্রুপে যুক্ত হয়েছেন।`
          : `Joined "${data.group.name}". You can switch between any of your joined groups anytime.`
      );
    } finally {
      setGroupActionLoading(false);
    }
  }

  async function handleLeaveGroup(groupId: string) {
    setError(null);
    setNotice(null);
    setGroupActionLoading(true);
    try {
      const res = await fetch(`/api/v1/groups/${groupId}/leave`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to leave group.");
        return;
      }

      const remaining = await refreshGroupList();
      const nextId = remaining[0]?.id ?? null;
      setSelectedGroupId(nextId);
      if (nextId) {
        await loadGroupThoughts(nextId, { page: 1 });
      } else {
        setThoughts([]);
        setPagination({
          page: 1,
          pageSize: DEFAULT_PAGE_SIZE,
          totalCount: 0,
          totalPages: 1,
        });
      }
      setNotice(
        isBn
          ? "গ্রুপ থেকে প্রস্থান করা হয়েছে; আপনার গ্রুপ পোস্টগুলো প্রাইভেটে ফিরে গেছে।"
          : "Left group. Any thoughts you posted there are safely moved back to your private library."
      );
    } finally {
      setGroupActionLoading(false);
    }
  }

  async function handlePostGroupThought(e: FormEvent) {
    e.preventDefault();
    if (!activeGroup) return;
    setError(null);
    setNotice(null);
    setPosting(true);
    try {
      const res = await fetch(`/api/v1/groups/${activeGroup.id}/thoughts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || null,
          content,
          language,
          thoughtType,
          categoryIds: selectedCategoryIds,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to post thought to group.");
        return;
      }

      setTitle("");
      setContent("");
      setSelectedCategoryIds([]);
      setNotice(
        isBn
          ? `"${activeGroup.name}" গ্রুপে আপনার ভাবনা পোস্ট হয়েছে।`
          : `Posted thought directly to "${activeGroup.name}".`
      );
      await Promise.all([
        loadGroupThoughts(activeGroup.id, { page: 1 }),
        refreshGroupList(),
      ]);
    } finally {
      setPosting(false);
    }
  }

  async function handleMakePrivate(thoughtId: string) {
    if (!activeGroup) return;
    const res = await fetch(`/api/v1/thoughts/${thoughtId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility: "private", makePrivate: true }),
    });
    if (res.ok) {
      setNotice(
        isBn
          ? "ভাবনাটি গ্রুপ থেকে সরিয়ে প্রাইভেট করা হয়েছে।"
          : "Moved thought back to your private thoughts only."
      );
      await Promise.all([
        loadGroupThoughts(activeGroup.id, { page: 1 }),
        refreshGroupList(),
      ]);
    }
  }

  async function handleCopyCode(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[310px_1fr] lg:items-start">
        {/* Left Rail: Multi-group Switcher + Create / Join */}
        <aside className="space-y-5">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-foreground">
                {isBn ? "আপনার গ্রুপসমূহ" : "Your Groups"}
              </h2>
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                {groups.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {isBn
                ? "আপনি একসাথে একাধিক গ্রুপে যুক্ত থাকতে এবং আলাদাভাবে পোস্ট করতে পারেন।"
                : "Stay in multiple groups and switch between them anytime."}
            </p>

            <div className="mt-4 space-y-2">
              {groups.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">
                  {isBn
                    ? "এখনো কোনো গ্রুপে নেই। নিচে নতুন গ্রুপ খুলুন বা কোড দিয়ে যুক্ত হোন।"
                    : "Not in any groups yet. Create one or join with an invite code below."}
                </p>
              ) : (
                groups.map((group) => {
                  const isActive = group.id === selectedGroupId;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => void selectGroup(group.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        isActive
                          ? "border-accent bg-accent-soft/70"
                          : "border-border bg-background hover:bg-subtle"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {group.name}
                        </span>
                        <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted">
                          {group.myRole}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {group._count.members} {isBn ? "সদস্য" : "members"} ·{" "}
                        {group._count.thoughts} {isBn ? "ভাবনা" : "thoughts"}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Join with Invite Code */}
          <form
            onSubmit={handleJoinGroup}
            className="space-y-3 rounded-2xl border border-border bg-surface p-5"
          >
            <h3 className="text-sm font-semibold text-foreground">
              {isBn ? "কোড দিয়ে গ্রুপে যুক্ত হোন" : "Join Group by Invite Code"}
            </h3>
            <input
              type="text"
              required
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="e.g. OT-DHAKA1 or OT-BANGLA"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs uppercase text-foreground outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={groupActionLoading}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-subtle disabled:opacity-50"
            >
              {isBn ? "গ্রুপে যুক্ত হোন" : "Join Group"}
            </button>
          </form>

          {/* Create a New Group */}
          <form
            onSubmit={handleCreateGroup}
            className="space-y-3 rounded-2xl border border-border bg-surface p-5"
          >
            <h3 className="text-sm font-semibold text-foreground">
              {isBn ? "নতুন গ্রুপ তৈরি করুন" : "Create a New Group"}
            </h3>
            <input
              type="text"
              required
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder={isBn ? "গ্রুপের নাম..." : "Group name..."}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
            />
            <textarea
              rows={2}
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              placeholder={isBn ? "সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)..." : "Short description (optional)..."}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={groupActionLoading}
              className="w-full rounded-lg bg-[var(--btn-editorial)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {isBn ? "+ গ্রুপ তৈরি করুন" : "+ Create Group"}
            </button>
          </form>
        </aside>

        {/* Active Group Stream & Composer */}
        <div className="space-y-8">
          {!activeGroup ? (
            <section className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
              {isBn
                ? "ডানপাশে ভাবনা দেখতে একটি গ্রুপ নির্বাচন করুন বা যুক্ত হোন।"
                : "Select, create, or join a group using an invite code to share thoughts together."}
            </section>
          ) : (
            <>
              <section className="rounded-2xl border border-border bg-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-semibold text-foreground">
                        {activeGroup.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(activeGroup.inviteCode)}
                        className="rounded-full border border-border bg-background px-3 py-0.5 text-xs font-mono font-semibold text-accent hover:bg-subtle"
                      >
                        {copiedCode === activeGroup.inviteCode
                          ? "Copied!"
                          : `Code: ${activeGroup.inviteCode}`}
                      </button>
                    </div>
                    {activeGroup.description && (
                      <p className="mt-1.5 text-sm text-muted">{activeGroup.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={groupActionLoading}
                    onClick={() => void handleLeaveGroup(activeGroup.id)}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    {isBn ? "গ্রুপ ছাড়ুন" : "Leave Group"}
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                  {activeGroup.members.map((m) => (
                    <span
                      key={m.user.id}
                      className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-muted"
                    >
                      {m.user.displayName} (@{m.user.username}) · {m.role}
                    </span>
                  ))}
                </div>
              </section>

              {/* Group Thought Composer */}
              <form
                onSubmit={handlePostGroupThought}
                className="space-y-4 rounded-2xl border border-border bg-surface p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-foreground">
                    {isBn
                      ? `"${activeGroup.name}" গ্রুপে ভাবনা লিখুন`
                      : `Post a Thought to ${activeGroup.name}`}
                  </h3>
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

                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isBn ? "ঐচ্ছিক শিরোনাম..." : "Optional title..."}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground outline-none focus:border-accent"
                />

                <textarea
                  required
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={
                    isBn
                      ? "গ্রুপের সদস্যদের সাথে আপনার ভাবনা শেয়ার করুন..."
                      : "Share a reflection, idea, or prompt with members of this group..."
                  }
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-accent"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    aria-label="Group post language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as typeof language)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="en">English (en)</option>
                    <option value="bn">বাংলা (bn)</option>
                    <option value="banglish">Banglish</option>
                    <option value="mixed">Mixed</option>
                  </select>

                  <select
                    aria-label="Group post type"
                    value={thoughtType}
                    onChange={(e) =>
                      setThoughtType(e.target.value as GroupThoughtItem["thoughtType"])
                    }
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
                </div>

                <div className="flex flex-wrap gap-1.5">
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

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={posting}
                    className="rounded-lg bg-[var(--btn-editorial)] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {posting
                      ? isBn
                        ? "পোস্ট হচ্ছে..."
                        : "Posting..."
                      : isBn
                        ? "গ্রুপে শেয়ার করুন"
                        : "Post to Group"}
                  </button>
                </div>
              </form>

              {/* Group Feed Search & Thoughts */}
              <section className="space-y-4">
                <div className="flex flex-col gap-2 border-b border-border pb-4 lg:flex-row lg:items-center">
                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void loadGroupThoughts(activeGroup.id, { page: 1 });
                      }
                    }}
                    placeholder={isBn ? "গ্রুপের ভাবনা খুঁজুন..." : "Search group thoughts..."}
                    className="min-h-[38px] flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground outline-none focus:border-accent"
                  />

                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <DateRangeInput
                      from={dateRange.from}
                      to={dateRange.to}
                      locale={locale}
                      onChange={setDateRange}
                      onApply={(nextRange) =>
                        void loadGroupThoughts(activeGroup.id, {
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
                        void loadGroupThoughts(activeGroup.id, {
                          categoryIds: nextIds,
                          page: 1,
                        })
                      }
                    />

                    <button
                      type="button"
                      onClick={() => void loadGroupThoughts(activeGroup.id, { page: 1 })}
                      className="min-h-[38px] rounded-lg bg-[var(--btn-editorial)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      {isBn ? "খুঁজুন ›" : "Search ›"}
                    </button>
                  </div>
                </div>

                {thoughts.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
                    {isBn
                      ? "এই গ্রুপে এখনো কোনো ভাবনা পোস্ট করা হয়নি।"
                      : "No thoughts posted in this group yet. Share the first one above."}
                  </div>
                ) : (
                  <div>
                    {thoughts.map((item) => (
                      <article
                        key={item.id}
                        className="border-b border-border py-6 last:border-b-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted">
                            {item.author?.displayName ?? "Member"} (@{item.author?.username ?? "member"})
                          </span>
                          <div className="flex items-center gap-3 text-xs text-muted">
                            <time>{formatUtcDate(item.updatedAt)}</time>
                            {item.author?.id === currentUserId && (
                              <button
                                type="button"
                                onClick={() => void handleMakePrivate(item.id)}
                                className="font-medium text-accent hover:underline"
                              >
                                {isBn ? "প্রাইভেটে সরান" : "Move to Private"}
                              </button>
                            )}
                          </div>
                        </div>

                        {item.title && (
                          <h4 className="mt-1.5 text-lg font-semibold text-foreground">
                            {item.title}
                          </h4>
                        )}
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                          {item.content}
                        </p>

                        {item.categories.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.categories.map(({ category }) => (
                              <span
                                key={category.id}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted"
                              >
                                {category.icon} {isBn ? category.nameBn : category.nameEn}
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                <PaginationBar
                  page={pagination.page}
                  pageSize={pagination.pageSize}
                  totalCount={pagination.totalCount}
                  totalPages={pagination.totalPages}
                  locale={locale}
                  onPageChange={(nextPage) =>
                    void loadGroupThoughts(activeGroup.id, { page: nextPage })
                  }
                  onPageSizeChange={(nextSize) =>
                    void loadGroupThoughts(activeGroup.id, { page: 1, pageSize: nextSize })
                  }
                />
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
