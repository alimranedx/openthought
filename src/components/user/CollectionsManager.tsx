"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface CollectionItem {
  id: string;
  title: string;
  description: string | null;
  items: {
    thought: {
      id: string;
      publicId: string;
      title: string | null;
      content: string;
      language: string;
      visibility: string;
    };
  }[];
}

export function CollectionsManager({
  initialCollections,
}: {
  initialCollections: CollectionItem[];
}) {
  const router = useRouter();
  const [collections, setCollections] = useState<CollectionItem[]>(initialCollections);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/v1/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description.trim() || null }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to create collection.");
        return;
      }

      setTitle("");
      setDescription("");
      const listRes = await fetch("/api/v1/collections");
      if (listRes.ok) {
        const listData = (await listRes.json()) as { collections: CollectionItem[] };
        setCollections(listData.collections);
      }
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-4">
        <h2 className="text-lg font-semibold text-foreground">New Collection</h2>
        <p className="mt-1 text-xs text-muted">
          Group personal or saved thoughts by life season, topic, or future post.
        </p>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="col-title" className="block text-xs font-medium text-muted">
              Collection Name
            </label>
            <input
              id="col-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Quiet Reminders"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label htmlFor="col-desc" className="block text-xs font-medium text-muted">
              Description (optional)
            </label>
            <textarea
              id="col-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why are you collecting these thoughts?"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-[var(--btn-editorial)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create Collection"}
          </button>
        </form>
      </section>

      <section className="space-y-4 lg:col-span-8">
        {collections.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
            No collections yet. Create one on the left to organize your thoughts.
          </div>
        ) : (
          collections.map((col) => (
            <div key={col.id} className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{col.title}</h3>
                  {col.description && (
                    <p className="mt-1 text-xs text-muted">{col.description}</p>
                  )}
                </div>
                <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs text-muted">
                  {col.items.length} items
                </span>
              </div>

              {col.items.length > 0 && (
                <ul className="mt-4 divide-y divide-border border-t border-border">
                  {col.items.map(({ thought }) => (
                    <li key={thought.id} className="py-3 text-sm">
                      <Link
                        href={
                          thought.visibility === "public"
                            ? `/thoughts/${thought.publicId}`
                            : "/my-thoughts"
                        }
                        className="font-medium text-foreground hover:text-accent"
                      >
                        {thought.title || thought.content.slice(0, 80)}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted">{thought.content}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
