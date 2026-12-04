"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { VoiceDictationButton } from "@/components/ui/VoiceDictationButton";
import { appendSpokenText } from "@/lib/admin-utils";

export interface CategoryRecord {
  id: string;
  slug: string;
  icon: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string | null;
  descriptionBn: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  _count: { thoughts: number };
}

interface AdminCategoriesManagerProps {
  initialCategories: CategoryRecord[];
}

const ICON_PRESETS = ["💭", "❤️", "🌧️", "🔥", "🧠", "🤝", "😊", "🎯", "🙏", "🌅", "🌱", "🕯️", "🌙", "📖", "🏡", "✨", "💡"];

/**
 * Full dynamic Category CRUD workspace with bilingual English & Bangla voice dictation.
 */
export function AdminCategoriesManager({ initialCategories }: AdminCategoriesManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRecord[]>(initialCategories);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden" | "featured">("all");

  // Form state (shared cleanly for Create & Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [icon, setIcon] = useState("💡");
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [slug, setSlug] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionBn, setDescriptionBn] = useState("");
  const [sortOrder, setSortOrder] = useState(initialCategories.length + 1);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return categories.filter((cat) => {
      if (statusFilter === "active" && !cat.isActive) return false;
      if (statusFilter === "hidden" && cat.isActive) return false;
      if (statusFilter === "featured" && !cat.isFeatured) return false;
      if (!q) return true;
      return (
        cat.nameEn.toLowerCase().includes(q) ||
        cat.nameBn.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q)
      );
    });
  }, [categories, searchTerm, statusFilter]);

  async function refreshCategories() {
    const res = await fetch("/api/v1/admin/categories");
    if (res.ok) {
      const data = (await res.json()) as { categories: CategoryRecord[] };
      setCategories(data.categories);
    }
  }

  function resetForm(nextOrder = categories.length + 1) {
    setEditingId(null);
    setIcon("💡");
    setNameEn("");
    setNameBn("");
    setSlug("");
    setDescriptionEn("");
    setDescriptionBn("");
    setSortOrder(nextOrder);
    setIsActive(true);
    setIsFeatured(true);
  }

  function startEditing(cat: CategoryRecord) {
    setEditingId(cat.id);
    setIcon(cat.icon);
    setNameEn(cat.nameEn);
    setNameBn(cat.nameBn);
    setSlug(cat.slug);
    setDescriptionEn(cat.descriptionEn ?? "");
    setDescriptionBn(cat.descriptionBn ?? "");
    setSortOrder(cat.sortOrder);
    setIsActive(cat.isActive);
    setIsFeatured(cat.isFeatured);
    setError(null);
    setSuccessMsg(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const payload = {
      icon: icon.trim() || "💭",
      nameEn,
      nameBn,
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      descriptionEn: descriptionEn.trim() || null,
      descriptionBn: descriptionBn.trim() || null,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      isFeatured,
    };

    try {
      const endpoint = editingId
        ? `/api/v1/admin/categories/${editingId}`
        : "/api/v1/admin/categories";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save category.");
        return;
      }

      const wasEdit = Boolean(editingId);
      resetForm(categories.length + (wasEdit ? 1 : 2));
      setSuccessMsg(wasEdit ? "Category updated successfully." : "Category added to MySQL table!");
      await refreshCategories();
      router.refresh();
    } catch {
      setError("Network error while saving category.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleFlag(cat: CategoryRecord, field: "isActive" | "isFeatured") {
    setError(null);
    const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !cat[field] }),
    });
    if (res.ok) {
      await refreshCategories();
      router.refresh();
    }
  }

  async function handleMoveOrder(cat: CategoryRecord, delta: number) {
    setError(null);
    const nextOrder = Math.max(0, cat.sortOrder + delta);
    const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sortOrder: nextOrder }),
    });
    if (res.ok) {
      await refreshCategories();
      router.refresh();
    }
  }

  async function handleDelete(cat: CategoryRecord) {
    setError(null);
    setSuccessMsg(null);
    const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };
    setConfirmDeleteId(null);
    if (!res.ok) {
      setError(data.error ?? "Failed to delete category.");
      return;
    }
    if (editingId === cat.id) {
      resetForm();
    }
    setSuccessMsg(`Deleted category "${cat.nameEn}".`);
    await refreshCategories();
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Create / Edit Category Form with Voice Input */}
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {editingId ? "Edit Category" : "Add Dynamic Category"}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Supports typing or voice input in both English and বাংলা.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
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

          {/* Icon + Quick Emoji Picker */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cat-icon" className="block text-xs font-medium text-muted">
                Icon
              </label>
              <span className="text-[11px] text-muted">Click a preset or type any emoji</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="cat-icon"
                type="text"
                required
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-lg"
              />
              <div className="flex flex-wrap gap-1">
                {ICON_PRESETS.slice(0, 10).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setIcon(emoji)}
                    className={`rounded border px-1.5 py-0.5 text-sm hover:bg-subtle ${
                      icon === emoji ? "border-accent bg-accent-soft" : "border-border"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* English Name + EN Voice Input */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cat-name-en" className="block text-xs font-medium text-muted">
                English Name
              </label>
              <VoiceDictationButton
                locale="en-US"
                compact
                onTranscript={(text) => setNameEn((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <input
              id="cat-name-en"
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g., Career & purpose"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          {/* Bangla Name + Bangla Voice Input */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cat-name-bn" className="block text-xs font-medium text-muted">
                Bangla Name (বাংলা নাম)
              </label>
              <VoiceDictationButton
                locale="bn-BD"
                compact
                onTranscript={(text) => setNameBn((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <input
              id="cat-name-bn"
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="যেমন: কর্মজীবন ও লক্ষ্য"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-slug" className="block text-xs font-medium text-muted">
                Slug (auto if blank)
              </label>
              <input
                id="cat-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="career-purpose"
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label htmlFor="cat-order" className="block text-xs font-medium text-muted">
                Sort Order
              </label>
              <input
                id="cat-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          {/* Descriptions (EN & BN) with Voice Input */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cat-desc-en" className="block text-xs font-medium text-muted">
                Description (English, optional)
              </label>
              <VoiceDictationButton
                locale="en-US"
                compact
                onTranscript={(text) => setDescriptionEn((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <input
              id="cat-desc-en"
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              placeholder="What kind of thoughts belong here?"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cat-desc-bn" className="block text-xs font-medium text-muted">
                Description (বাংলা বিবরণ, optional)
              </label>
              <VoiceDictationButton
                locale="bn-BD"
                compact
                onTranscript={(text) => setDescriptionBn((prev) => appendSpokenText(prev, text))}
              />
            </div>
            <input
              id="cat-desc-bn"
              type="text"
              value={descriptionBn}
              onChange={(e) => setDescriptionBn(e.target.value)}
              placeholder="এই ক্যাটাগরিতে কোন ধরনের ভাবনা থাকবে?"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div className="flex items-center gap-5 text-sm">
            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on Home
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting
              ? editingId
                ? "Saving changes..."
                : "Creating..."
              : editingId
                ? "Update Category"
                : "Create Category"}
          </button>
        </form>
      </section>

      {/* Categories Table + Search/Filter */}
      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3.5">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search categories (EN / বাংলা / slug)..."
            className="min-w-[180px] flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-accent"
          />
          <select
            aria-label="Filter categories by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground"
          >
            <option value="all">All ({categories.length})</option>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
            <option value="featured">Featured</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-subtle text-[11px] uppercase text-muted">
              <tr>
                <th className="px-3.5 py-3">Order</th>
                <th className="px-3.5 py-3">Category (EN / বাংলা)</th>
                <th className="px-3.5 py-3">Thoughts</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCategories.map((cat) => (
                <tr
                  key={cat.id}
                  className={editingId === cat.id ? "bg-accent-soft/40" : "hover:bg-subtle/40"}
                >
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="w-6 text-xs font-mono text-muted">{cat.sortOrder}</span>
                      <button
                        type="button"
                        onClick={() => void handleMoveOrder(cat, -1)}
                        className="rounded border border-border px-1.5 py-0.5 text-xs hover:bg-subtle"
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMoveOrder(cat, 1)}
                        className="rounded border border-border px-1.5 py-0.5 text-xs hover:bg-subtle"
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td className="px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.icon}</span>
                      <div className="min-w-0">
                        <div className="font-medium text-foreground">{cat.nameEn}</div>
                        <div className="text-xs text-muted">
                          {cat.nameBn} · <span className="font-mono">{cat.slug}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 text-xs font-medium text-foreground">
                    <Link
                      href={`/admin/thoughts?categoryId=${cat.id}`}
                      className="hover:text-accent hover:underline"
                    >
                      {cat._count.thoughts}
                    </Link>
                  </td>
                  <td className="px-3.5 py-3">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleFlag(cat, "isActive")}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          cat.isActive
                            ? "bg-accent-soft text-accent"
                            : "bg-subtle text-muted"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleFlag(cat, "isFeatured")}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          cat.isFeatured
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            : "bg-subtle text-muted"
                        }`}
                      >
                        {cat.isFeatured ? "Featured" : "Standard"}
                      </button>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => startEditing(cat)}
                        className="font-medium text-accent hover:underline"
                      >
                        Edit
                      </button>
                      {confirmDeleteId === cat.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDelete(cat)}
                            className="font-semibold text-red-600 hover:underline dark:text-red-400"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-muted hover:text-foreground"
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(cat.id)}
                          className="text-red-600 hover:underline dark:text-red-400"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
