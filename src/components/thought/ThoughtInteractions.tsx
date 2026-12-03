"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface ThoughtInteractionsProps {
  thoughtId: string;
  publicId: string;
  initialLikesCount: number;
  initialLiked: boolean;
  initialSaved: boolean;
  isLoggedIn: boolean;
  collections: { id: string; title: string }[];
}

export function ThoughtInteractions({
  thoughtId,
  publicId,
  initialLikesCount,
  initialLiked,
  initialSaved,
  isLoggedIn,
  collections,
}: ThoughtInteractionsProps) {
  const router = useRouter();
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [liked, setLiked] = useState(initialLiked);
  const [saved, setSaved] = useState(initialSaved);
  const [selectedCollectionId, setSelectedCollectionId] = useState(collections[0]?.id ?? "");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLike() {
    if (!isLoggedIn) {
      router.push(`/login?next=/thoughts/${publicId}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/public/thoughts/${publicId}/like`, { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { liked: boolean; likesCount: number };
        setLiked(data.liked);
        setLikesCount(data.likesCount);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (!isLoggedIn) {
      router.push(`/login?next=/thoughts/${publicId}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/saved-thoughts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thoughtId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { saved: boolean };
        setSaved(data.saved);
        setStatusMessage(data.saved ? "Saved to your library." : "Removed from saved thoughts.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddToCollection() {
    if (!selectedCollectionId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/collections/${selectedCollectionId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thoughtId }),
      });
      if (res.ok) {
        setStatusMessage("Added to collection.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-3 border-t border-border pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleLike()}
          className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
            liked
              ? "border-accent bg-accent text-white"
              : "border-border bg-surface text-foreground hover:bg-subtle"
          }`}
        >
          ♥ {liked ? "Liked" : "Like"} ({likesCount})
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSave()}
          className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
            saved
              ? "border-accent bg-accent-soft text-accent"
              : "border-border bg-surface text-foreground hover:bg-subtle"
          }`}
        >
          🔖 {saved ? "Saved" : "Save to Library"}
        </button>

        {isLoggedIn && collections.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Choose collection"
              value={selectedCollectionId}
              onChange={(e) => setSelectedCollectionId(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground"
            >
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAddToCollection()}
              className="rounded-lg border border-border bg-subtle px-3 py-2 text-xs font-medium text-foreground hover:opacity-80"
            >
              + Collection
            </button>
          </div>
        )}
      </div>

      {statusMessage && <p className="text-xs text-accent">{statusMessage}</p>}
    </div>
  );
}
