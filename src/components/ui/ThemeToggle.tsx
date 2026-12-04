"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n";
import {
  applyThemeToDocument,
  getNextToggledTheme,
  getStoredThemePreference,
  resolveEffectiveTheme,
  setStoredThemePreference,
  THEME_CHANGE_EVENT,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  mq?.addEventListener("change", callback);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
    mq?.removeEventListener("change", callback);
  };
}

function getThemeSnapshot(): string {
  if (typeof window === "undefined") return "system|light";
  const pref = getStoredThemePreference();
  const sysDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveEffectiveTheme(pref, sysDark);
  return `${pref}|${resolved}`;
}

function getServerThemeSnapshot(): string {
  return "system|light";
}

function useThemeState(): { preference: ThemePreference; resolved: ResolvedTheme } {
  const snapshot = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [pref, resolved] = snapshot.split("|") as [ThemePreference, ResolvedTheme];

  // Keep DOM root synced if OS color scheme changes while preference is "system"
  useEffect(() => {
    applyThemeToDocument(pref);
  }, [pref, resolved]);

  return { preference: pref, resolved };
}

/**
 * Compact header button toggling cleanly between Light and Dark themes.
 */
export function ThemeToggleButton({ locale = "en" }: { locale?: Locale }) {
  const { resolved } = useThemeState();
  const isDark = resolved === "dark";
  const isBn = locale === "bn";

  const label = isDark
    ? isBn
      ? "লাইট মোড চালু করুন"
      : "Switch to light mode"
    : isBn
      ? "ডার্ক মোড চালু করুন"
      : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => setStoredThemePreference(getNextToggledTheme(resolved))}
      aria-label={label}
      title={label}
      className="inline-flex h-7 items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/20 hover:text-white"
    >
      {isDark ? (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M13.2 9.8A5.6 5.6 0 0 1 6.2 2.8a5.6 5.6 0 1 0 7 7Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className="hidden sm:inline">
        {isDark ? (isBn ? "লাইট" : "Light") : isBn ? "ডার্ক" : "Dark"}
      </span>
    </button>
  );
}

/**
 * Three-option theme preference selector (Light / Dark / System) for User Panel Settings.
 */
export function ThemePreferenceCards({ locale = "en" }: { locale?: Locale }) {
  const { preference, resolved } = useThemeState();
  const isBn = locale === "bn";

  const options: {
    value: ThemePreference;
    icon: string;
    title: string;
    desc: string;
  }[] = [
    {
      value: "light",
      icon: "☀️",
      title: isBn ? "লাইট মোড" : "Light",
      desc: isBn ? "উষ্ণ কাগজের মতো উজ্জ্বল থিম" : "Warm paper editorial surface",
    },
    {
      value: "dark",
      icon: "🌙",
      title: isBn ? "ডার্ক মোড" : "Dark",
      desc: isBn ? "চোখের জন্য আরামদায়ক গাঢ় থিম" : "Calm charcoal night surface",
    },
    {
      value: "system",
      icon: "💻",
      title: isBn ? "সিস্টেম" : "System",
      desc: isBn
        ? `ডিভাইস অনুযায়ী (${resolved === "dark" ? "ডার্ক" : "লাইট"})`
        : `Matches device (${resolved})`,
    },
  ];

  return (
    <div className="space-y-2.5">
      <div>
        <p className="text-sm font-medium text-foreground">
          {isBn ? "থিম ও প্রদর্শনী" : "Appearance Theme"}
        </p>
        <p className="text-xs text-muted">
          {isBn
            ? "আপনার ইউজার প্যানেলের জন্য লাইট বা ডার্ক মোড বেছে নিন।"
            : "Choose Light, Dark, or System mode for your personal workspace."}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={isBn ? "থিম নির্বাচন করুন" : "Select appearance theme"}
        className="grid gap-2.5 sm:grid-cols-3"
      >
        {options.map((opt) => {
          const active = preference === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setStoredThemePreference(opt.value)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                active
                  ? "border-accent bg-accent-soft text-foreground"
                  : "border-border bg-background text-foreground hover:bg-subtle"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <span>{opt.icon}</span>
                  <span>{opt.title}</span>
                </span>
                {active && (
                  <span className="text-[10px] font-bold text-accent">✓</span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted">{opt.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
