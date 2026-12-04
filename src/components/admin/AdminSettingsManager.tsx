"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { VoiceDictationButton } from "@/components/ui/VoiceDictationButton";
import {
  appendSpokenText,
  type DynamicSystemSettings,
  type SpeechLocale,
} from "@/lib/admin-utils";

interface AdminSettingsManagerProps {
  initialSettings: DynamicSystemSettings;
  adminProfile: {
    displayName: string;
    email: string;
    username: string;
    preferredLocale: "en" | "bn";
  };
}

/**
 * Dynamic platform settings (stored in MySQL system_settings) + admin profile & password controls.
 */
export function AdminSettingsManager({
  initialSettings,
  adminProfile,
}: AdminSettingsManagerProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<DynamicSystemSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);

  // Admin profile
  const [displayName, setDisplayName] = useState(adminProfile.displayName);
  const [preferredLocale, setPreferredLocale] = useState<"en" | "bn">(
    adminProfile.preferredLocale
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSettingsMsg(null);
    setSettingsErr(null);
    setSavingSettings(true);

    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        settings?: DynamicSystemSettings;
        error?: string;
      };
      if (!res.ok) {
        setSettingsErr(data.error ?? "Could not save platform settings.");
        return;
      }
      if (data.settings) setSettings(data.settings);
      setSettingsMsg("Platform settings saved and live across OpenThought.");
      router.refresh();
    } catch {
      setSettingsErr("Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/v1/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, preferredLocale }),
      });
      if (res.ok) {
        setProfileMsg("Admin profile updated.");
        router.refresh();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);
    setSavingPassword(true);
    try {
      const res = await fetch("/api/v1/admin/settings/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPasswordErr(data.error ?? "Failed to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMsg("Admin password updated cleanly.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Dynamic Site Settings */}
      <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-7">
        <h2 className="text-lg font-semibold text-foreground">Dynamic Site Settings</h2>
        <p className="mt-1 text-xs text-muted">
          Persisted in <code className="font-mono">system_settings</code> and applied immediately
          across the public hero, registration, pagination, and voice defaults.
        </p>

        <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
          {settingsErr && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {settingsErr}
            </div>
          )}
          {settingsMsg && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              {settingsMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="site-tagline-en" className="block text-xs font-medium text-muted">
                Hero Headline (English)
              </label>
              <VoiceDictationButton
                locale="en-US"
                compact
                onTranscript={(text) =>
                  setSettings((prev) => ({
                    ...prev,
                    siteTaglineEn: appendSpokenText(prev.siteTaglineEn, text),
                  }))
                }
              />
            </div>
            <input
              id="site-tagline-en"
              type="text"
              required
              value={settings.siteTaglineEn}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, siteTaglineEn: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="site-tagline-bn" className="block text-xs font-medium text-muted">
                Hero Headline (বাংলা)
              </label>
              <VoiceDictationButton
                locale="bn-BD"
                compact
                onTranscript={(text) =>
                  setSettings((prev) => ({
                    ...prev,
                    siteTaglineBn: appendSpokenText(prev.siteTaglineBn, text),
                  }))
                }
              />
            </div>
            <input
              id="site-tagline-bn"
              type="text"
              required
              value={settings.siteTaglineBn}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, siteTaglineBn: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div className="rounded-xl border border-border bg-background p-4 space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    announcementEnabled: e.target.checked,
                  }))
                }
              />
              Show Top Announcement Banner on Homepage
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="ann-en" className="text-xs text-muted">
                    Banner Text (EN)
                  </label>
                  <VoiceDictationButton
                    locale="en-US"
                    compact
                    onTranscript={(text) =>
                      setSettings((prev) => ({
                        ...prev,
                        announcementTextEn: appendSpokenText(prev.announcementTextEn, text),
                      }))
                    }
                  />
                </div>
                <input
                  id="ann-en"
                  type="text"
                  value={settings.announcementTextEn}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      announcementTextEn: e.target.value,
                    }))
                  }
                  placeholder="Optional site-wide notice..."
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="ann-bn" className="text-xs text-muted">
                    Banner Text (বাংলা)
                  </label>
                  <VoiceDictationButton
                    locale="bn-BD"
                    compact
                    onTranscript={(text) =>
                      setSettings((prev) => ({
                        ...prev,
                        announcementTextBn: appendSpokenText(prev.announcementTextBn, text),
                      }))
                    }
                  />
                </div>
                <input
                  id="ann-bn"
                  type="text"
                  value={settings.announcementTextBn}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      announcementTextBn: e.target.value,
                    }))
                  }
                  placeholder="ঐচ্ছিক সাইট বিজ্ঞপ্তি..."
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="default-page-size" className="block text-xs font-medium text-muted">
                Default Feed Page Size
              </label>
              <select
                id="default-page-size"
                value={settings.defaultFeedPageSize}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultFeedPageSize: Number(e.target.value) as 5 | 10 | 20,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value={5}>5 thoughts per page</option>
                <option value={10}>10 thoughts per page</option>
                <option value={20}>20 thoughts per page</option>
              </select>
            </div>

            <div>
              <label htmlFor="default-voice-locale" className="block text-xs font-medium text-muted">
                Default Voice Dictation Language
              </label>
              <select
                id="default-voice-locale"
                value={settings.defaultVoiceLocale}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultVoiceLocale: e.target.value as SpeechLocale,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="en-US">English (en-US)</option>
                <option value="bn-BD">বাংলা (bn-BD)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1 text-sm">
            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={settings.allowPublicSignup}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    allowPublicSignup: e.target.checked,
                  }))
                }
              />
              Allow new public user registrations
            </label>

            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={settings.requireModerationReview}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    requireModerationReview: e.target.checked,
                  }))
                }
              />
              Require admin moderation before user thoughts become public
            </label>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {savingSettings ? "Saving settings..." : "Save Platform Settings"}
          </button>
        </form>
      </section>

      {/* Admin Profile & Password */}
      <div className="space-y-6 lg:col-span-5">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">Admin Profile</h2>
          <p className="mt-0.5 text-xs text-muted">
            Signed in as @{adminProfile.username} ({adminProfile.email})
          </p>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
            {profileMsg && (
              <p className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                {profileMsg}
              </p>
            )}
            <div>
              <label htmlFor="admin-display-name" className="block text-xs font-medium text-muted">
                Display Name
              </label>
              <input
                id="admin-display-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label htmlFor="admin-locale" className="block text-xs font-medium text-muted">
                Preferred Locale
              </label>
              <select
                id="admin-locale"
                value={preferredLocale}
                onChange={(e) => setPreferredLocale(e.target.value as "en" | "bn")}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg border border-border bg-subtle px-4 py-2 text-xs font-semibold text-foreground hover:opacity-85 disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Update Profile"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">Security &amp; Password</h2>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            {passwordErr && (
              <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {passwordErr}
              </p>
            )}
            {passwordMsg && (
              <p className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                {passwordMsg}
              </p>
            )}

            <div>
              <label htmlFor="cur-pw" className="block text-xs font-medium text-muted">
                Current Password
              </label>
              <input
                id="cur-pw"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label htmlFor="new-pw" className="block text-xs font-medium text-muted">
                New Password (min 8 characters)
              </label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-[#6e6a65] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {savingPassword ? "Updating..." : "Change Password"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
