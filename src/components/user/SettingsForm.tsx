"use client";

import Link from "next/link";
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
  const isBn = locale === "bn";

  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [preferredLocale, setPreferredLocale] = useState<"en" | "bn">(user.preferredLocale);
  const [isProfilePublic, setIsProfilePublic] = useState(user.isProfilePublic);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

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
          username,
          email,
          phone: phone.trim() || null,
          bio: bio.trim() || null,
          preferredLocale,
          isProfilePublic,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { phone?: string | null; username?: string; email?: string };
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to update settings.");
        return;
      }

      if (data.user?.phone !== undefined) {
        setPhone(data.user.phone ?? "");
      }
      setSavedMsg(
        isBn
          ? "প্রোফাইল এবং অ্যাকাউন্ট তথ্য সফলভাবে আপডেট হয়েছে।"
          : "Profile details and account preferences updated."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setChangingPassword(true);
    setPwMsg(null);
    setPwError(null);

    try {
      const res = await fetch("/api/v1/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPwError(data.error ?? "Failed to update password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setPwMsg(isBn ? "পাসওয়ার্ড পরিবর্তন করা হয়েছে।" : "Password updated successfully.");
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick Shortcuts to Own Thoughts & Groups */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-6 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            {isBn ? "আপনার একান্ত ওয়ার্কস্পেস" : "Your Personal Workspace"}
          </p>
          <p className="mt-0.5 text-sm text-foreground">
            {isBn
              ? "শুধু আপনার নিজের ভাবনা, প্রিয় তালিকা, ব্যবহার স্ট্যাটাস ও গ্রুপ দেখুন।"
              : "Manage only your own thoughts, favorites, usage statuses, and joined groups."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/my-thoughts"
            className="rounded-lg bg-[var(--btn-editorial)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {isBn ? "আমার ভাবনাসমূহ →" : "View My Thoughts Only →"}
          </Link>
          <Link
            href="/groups"
            className="rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-subtle"
          >
            {isBn ? "গ্রুপ ওয়ার্কস্পেস →" : "My Groups →"}
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <ThemePreferenceCards locale={locale} />
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {isBn ? "প্রোফাইল আপডেট" : "Profile Information"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {isBn
              ? "আপনার নাম, ইউজারনেম, ইমেইল বা ফোন নম্বর আপডেট করুন (যেকোনোটি দিয়ে সাইন ইন করা যাবে)।"
              : "Update your name, handle, email, or phone number (you can sign in using phone, email, or username)."}
          </p>
        </div>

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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-name" className="block text-sm font-medium text-foreground">
              {isBn ? "প্রদর্শিত নাম" : "Display Name"}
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
            <label htmlFor="settings-username" className="block text-sm font-medium text-foreground">
              {isBn ? "ইউজারনেম" : "Username"}
            </label>
            <input
              id="settings-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label htmlFor="settings-email" className="block text-sm font-medium text-foreground">
              {isBn ? "ইমেইল" : "Email Address"}
            </label>
            <input
              id="settings-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label htmlFor="settings-phone" className="block text-sm font-medium text-foreground">
              {isBn ? "ফোন নম্বর (লগইনের জন্য)" : "Phone Number (for login)"}
            </label>
            <input
              id="settings-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01711000000 or +8801711000000"
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
            />
          </div>
        </div>

        <div>
          <label htmlFor="settings-bio" className="block text-sm font-medium text-foreground">
            {isBn ? "পরিচিতি (ঐচ্ছিক)" : "Bio (optional)"}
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
            {isBn ? "পছন্দের ভাষা" : "Preferred Language"}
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
            {isBn
              ? "পাবলিক ভাবনায় আমার নাম প্রদর্শন করুন (ব্যক্তিগত বা গ্রুপের ভাবনা কখনোই সবার জন্য উন্মুক্ত হবে না)।"
              : "Show my display name on approved public thoughts (opt-in; private and group thoughts never appear in the public feed)."}
          </span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[var(--btn-editorial)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? (isBn ? "সংরক্ষণ হচ্ছে..." : "Saving...") : isBn ? "প্রোফাইল সংরক্ষণ" : "Save Profile Settings"}
        </button>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        className="space-y-4 rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {isBn ? "পাসওয়ার্ড পরিবর্তন" : "Change Password"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {isBn
              ? "আপনার অ্যাকাউন্টের পাসওয়ার্ড হালনাগাদ রাখুন।"
              : "Update your sign-in password at any time."}
          </p>
        </div>

        {pwError && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {pwError}
          </div>
        )}
        {pwMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {pwMsg}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="current-password" className="block text-sm font-medium text-foreground">
              {isBn ? "বর্তমান পাসওয়ার্ড" : "Current Password"}
            </label>
            <input
              id="current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-foreground">
              {isBn ? "নতুন পাসওয়ার্ড" : "New Password"}
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isBn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={changingPassword}
          className="rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-subtle disabled:opacity-50"
        >
          {changingPassword
            ? isBn
              ? "হালনাগাদ হচ্ছে..."
              : "Updating..."
            : isBn
              ? "পাসওয়ার্ড আপডেট করুন"
              : "Update Password"}
        </button>
      </form>
    </div>
  );
}
