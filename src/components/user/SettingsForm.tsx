"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ThemePreferenceCards } from "@/components/ui/ThemeToggle";
import type { Locale } from "@/i18n";
import type { AuthenticatedUser } from "@/lib/auth/session";

export function SettingsForm({
  user,
  locale = "en",
}: {
  user: AuthenticatedUser;
  locale?: Locale;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio ?? "");
  const [preferredLocale, setPreferredLocale] = useState<"en" | "bn">(user.preferredLocale);
  const [isProfilePublic, setIsProfilePublic] = useState(user.isProfilePublic);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);

    try {
      const res = await fetch("/api/v1/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio: bio.trim() || null,
          preferredLocale,
          isProfilePublic,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update settings.");
        return;
      }

      setSavedMsg("Profile preferences updated.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <ThemePreferenceCards locale={locale} />
      </section>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {savedMsg}
          </div>
        )}

      <div>
        <label htmlFor="settings-name" className="block text-sm font-medium text-foreground">
          Display Name
        </label>
        <input
          id="settings-name"
          type="text"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
        />
      </div>

      <div>
        <label htmlFor="settings-bio" className="block text-sm font-medium text-foreground">
          Bio (optional)
        </label>
        <textarea
          id="settings-bio"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
        />
      </div>

      <div>
        <label htmlFor="settings-locale" className="block text-sm font-medium text-foreground">
          Preferred Language
        </label>
        <select
          id="settings-locale"
          value={preferredLocale}
          onChange={(e) => setPreferredLocale(e.target.value as "en" | "bn")}
          className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
        >
          <option value="en">English</option>
          <option value="bn">বাংলা (Bangla)</option>
        </select>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-foreground">
        <input
          type="checkbox"
          checked={isProfilePublic}
          onChange={(e) => setIsProfilePublic(e.target.checked)}
          className="mt-1"
        />
        <span>
          Show my display name on approved public thoughts (opt-in; private thoughts never become
          public).
        </span>
      </label>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-[var(--btn-editorial)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </form>
    </div>
  );
}
