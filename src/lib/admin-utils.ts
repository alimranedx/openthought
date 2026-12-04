import type { Locale } from "@/i18n";

export type SpeechLocale = "en-US" | "bn-BD";

export interface DynamicSystemSettings {
  siteTaglineEn: string;
  siteTaglineBn: string;
  announcementEnabled: boolean;
  announcementTextEn: string;
  announcementTextBn: string;
  allowPublicSignup: boolean;
  requireModerationReview: boolean;
  defaultFeedPageSize: 5 | 10 | 20;
  defaultVoiceLocale: SpeechLocale;
}

export const DEFAULT_SYSTEM_SETTINGS: DynamicSystemSettings = {
  siteTaglineEn: "Every thought deserves a place.",
  siteTaglineBn: "প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।",
  announcementEnabled: false,
  announcementTextEn: "",
  announcementTextBn: "",
  allowPublicSignup: true,
  requireModerationReview: false,
  defaultFeedPageSize: 10,
  defaultVoiceLocale: "en-US",
};

/**
 * Calculates a clamped integer percentage [0, 100] for progress bars.
 */
export function calculateProgressPercent(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const pct = Math.round((part / total) * 100);
  return Math.max(0, Math.min(100, pct));
}

/**
 * Cleanly appends dictated speech text onto an existing input string.
 */
export function appendSpokenText(existing: string, spoken: string): string {
  const cleanSpoken = spoken.trim();
  if (!cleanSpoken) return existing;
  const trimmedRight = existing.replace(/\s+$/, "");
  if (!trimmedRight) return cleanSpoken;

  // Avoid inserting an extra space before punctuation marks
  if (/^[.,!?;:।]/.test(cleanSpoken)) {
    return `${trimmedRight}${cleanSpoken}`;
  }
  return `${trimmedRight} ${cleanSpoken}`;
}

/**
 * Maps a thought language code ("bn" / "en") to a Web Speech API locale,
 * falling back to the configured default locale for mixed or banglish thoughts.
 */
export function resolveSpeechLocale(
  thoughtLanguage?: string,
  fallback: SpeechLocale = "en-US"
): SpeechLocale {
  if (thoughtLanguage === "bn") {
    return "bn-BD";
  }
  if (thoughtLanguage === "en") {
    return "en-US";
  }
  return fallback;
}

/**
 * Parses SystemSetting key/value rows into a typed DynamicSystemSettings object.
 */
export function parseSystemSettingsRows(
  rows: { key: string; value: string }[]
): DynamicSystemSettings {
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rawPageSize = Number.parseInt(map.get("thoughts.defaultFeedPageSize") ?? "", 10);
  const defaultFeedPageSize: 5 | 10 | 20 =
    rawPageSize === 5 || rawPageSize === 10 || rawPageSize === 20
      ? rawPageSize
      : DEFAULT_SYSTEM_SETTINGS.defaultFeedPageSize;

  const rawVoice = map.get("voice.defaultLocale");
  const defaultVoiceLocale: SpeechLocale =
    rawVoice === "bn-BD" || rawVoice === "en-US"
      ? rawVoice
      : DEFAULT_SYSTEM_SETTINGS.defaultVoiceLocale;

  const parseBool = (key: string, fallback: boolean) => {
    const v = map.get(key);
    if (v === "true") return true;
    if (v === "false") return false;
    return fallback;
  };

  return {
    siteTaglineEn: map.get("site.taglineEn") || DEFAULT_SYSTEM_SETTINGS.siteTaglineEn,
    siteTaglineBn: map.get("site.taglineBn") || DEFAULT_SYSTEM_SETTINGS.siteTaglineBn,
    announcementEnabled: parseBool(
      "site.announcementEnabled",
      DEFAULT_SYSTEM_SETTINGS.announcementEnabled
    ),
    announcementTextEn: map.get("site.announcementTextEn") ?? "",
    announcementTextBn: map.get("site.announcementTextBn") ?? "",
    allowPublicSignup: parseBool(
      "registration.allowPublicSignup",
      DEFAULT_SYSTEM_SETTINGS.allowPublicSignup
    ),
    requireModerationReview: parseBool(
      "moderation.requireReview",
      DEFAULT_SYSTEM_SETTINGS.requireModerationReview
    ),
    defaultFeedPageSize,
    defaultVoiceLocale,
  };
}

/**
 * Serializes DynamicSystemSettings into key/value entries for persistence.
 */
export function serializeSystemSettings(
  settings: DynamicSystemSettings
): { key: string; value: string }[] {
  return [
    { key: "site.taglineEn", value: settings.siteTaglineEn },
    { key: "site.taglineBn", value: settings.siteTaglineBn },
    { key: "site.announcementEnabled", value: String(settings.announcementEnabled) },
    { key: "site.announcementTextEn", value: settings.announcementTextEn },
    { key: "site.announcementTextBn", value: settings.announcementTextBn },
    { key: "registration.allowPublicSignup", value: String(settings.allowPublicSignup) },
    { key: "moderation.requireReview", value: String(settings.requireModerationReview) },
    { key: "thoughts.defaultFeedPageSize", value: String(settings.defaultFeedPageSize) },
    { key: "voice.defaultLocale", value: settings.defaultVoiceLocale },
  ];
}

/**
 * Returns localized announcement text if announcement banner is enabled and non-empty.
 */
export function getActiveAnnouncementText(
  settings: DynamicSystemSettings,
  locale: Locale
): string | null {
  if (!settings.announcementEnabled) return null;
  const text =
    locale === "bn"
      ? settings.announcementTextBn.trim() || settings.announcementTextEn.trim()
      : settings.announcementTextEn.trim() || settings.announcementTextBn.trim();
  return text || null;
}
