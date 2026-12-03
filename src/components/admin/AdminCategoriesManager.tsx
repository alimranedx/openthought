"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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

export function AdminCategoriesManager({ initialCategories }: AdminCategoriesManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRecord[]>(initialCategories);

  const [icon, setIcon] = useState("💡");
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [slug, setSlug] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [sortOrder, setSortOrder] = useState(initialCategories.length + 1);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function refreshCategories() {
    const res = await fetch("/api/v1/admin/categories");
    if (res.ok) {
      const data = (await res.json()) as { categories: CategoryRecord[] };
      setCategories(data.categories);
    }
  }

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          icon: icon.trim() || "💭",
          nameEn,
          nameBn,
          ...(slug.trim() ? { slug: slug.trim() } : {}),
          descriptionEn: descriptionEn.trim() || null,
          sortOrder: Number(sortOrder) || 0,
          isActive,
          isFeatured,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to add category.");
        return;
      }

      setNameEn("");
      setNameBn("");
      setSlug("");
      setDescriptionEn("");
      setSortOrder((prev) => prev + 1);
      setSuccessMsg("Category added to MySQL table!");
      await refreshCategories();
      router.refresh();
    } catch {
      setError("Network error while creating category.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleFlag(
    cat: CategoryRecord,
    field: "isActive" | "isFeatured"
  ) {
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

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-4">
        <h2 className="text-lg font-semibold text-foreground">Add Dynamic Category</h2>
        <p className="mt-1 text-xs text-muted">
          Stored in the MySQL <code className="font-mono">categories</code> table and shown
          immediately across Public Discovery &amp; Admin.
        </p>

        <form onSubmit={handleCreateCategory} className="mt-5 space-y-4">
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

          <div className="grid grid-cols-4 gap-3">
            <div className="col-span-1">
              <label htmlFor="cat-icon" className="block text-xs font-medium text-muted">
                Icon
              </label>
              <input
                id="cat-icon"
                type="text"
                required
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-center text-base"
              />
            </div>

            <div className="col-span-3">
              <label htmlFor="cat-name-en" className="block text-xs font-medium text-muted">
                English Name
              </label>
              <input
                id="cat-name-en"
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g., Career & purpose"
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cat-name-bn" className="block text-xs font-medium text-muted">
              Bangla Name (বাংলা নাম)
            </label>
            <input
              id="cat-name-bn"
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="যেমন: কর্মজীবন ও লক্ষ্য"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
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

          <div>
            <label htmlFor="cat-desc-en" className="block text-xs font-medium text-muted">
              Short Description (optional)
            </label>
            <input
              id="cat-desc-en"
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              placeholder="What kind of thoughts belong here?"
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
            {submitting ? "Creating..." : "Create Category"}
          </button>
        </form>
      </section>

      <section className="space-y-3 lg:col-span-8">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-subtle text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Category (EN / বাংলা)</th>
                <th className="px-4 py-3">Thoughts</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-subtle/40">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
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
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.icon}</span>
                      <div>
                        <div className="font-medium text-foreground">{cat.nameEn}</div>
                        <div className="text-xs text-muted">
                          {cat.nameBn} · <span className="font-mono">{cat.slug}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-foreground">
                    {cat._count.thoughts}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleFlag(cat, "isActive")}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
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
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          cat.isFeatured
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            : "bg-subtle text-muted"
                        }`}
                      >
                        {cat.isFeatured ? "Featured" : "Standard"}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/thoughts?categoryId=${cat.id}`}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      + Add thought
                    </Link>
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
