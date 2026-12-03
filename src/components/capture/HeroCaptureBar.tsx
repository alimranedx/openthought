"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n";

interface HeroCaptureBarProps {
  isLoggedIn: boolean;
  locale: Locale;
}

export function HeroCaptureBar({ isLoggedIn, locale }: HeroCaptureBarProps) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      router.push(isLoggedIn ? "/my-thoughts" : "/register");
      return;
    }

    if (!isLoggedIn) {
      router.push(`/register?draft=${encodeURIComponent(trimmed)}`);
      return;
    }

    setSaving(true);
    setError(null);
    setSavedFeedback(null);

    try {
      const res = await fetch("/api/v1/thoughts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          language: /[\u0980-\u09FF]/.test(trimmed) ? "bn" : "en",
          thoughtType: "thought",
          submitForPublicReview: false,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save thought.");
        return;
      }

      setText("");
      setSavedFeedback(
        locale === "bn"
          ? "আপনার ভাবনাটি ব্যক্তিগত লাইব্রেরিতে সংরক্ষিত হয়েছে।"
          : "Saved privately to My Thoughts."
      );
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto mt-7 max-w-lg">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-0"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            locale === "bn"
              ? "মনে কী ভাবনা আসছে? লিখে রাখুন..."
              : "What's on your mind? Capture a thought..."
          }
          className="flex-1 rounded-md border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/70 outline-none focus:border-white sm:rounded-r-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-white px-5 py-2.5 text-xs font-semibold text-[#2f2d2a] transition-opacity hover:opacity-90 disabled:opacity-60 sm:rounded-l-none"
        >
          {saving
            ? "..."
            : isLoggedIn
              ? locale === "bn"
                ? "সংরক্ষণ করুন ›"
                : "Save Privately ›"
              : locale === "bn"
                ? "শুরু করুন ›"
                : "Capture ›"}
        </button>
      </form>

      {savedFeedback && (
        <p className="mt-2 text-xs text-emerald-100">
          {savedFeedback}{" "}
          <Link href="/my-thoughts" className="underline">
            {locale === "bn" ? "আমার ভাবনা দেখুন" : "Open My Thoughts →"}
          </Link>
        </p>
      )}
      {error && <p className="mt-2 text-xs text-red-200">{error}</p>}
    </div>
  );
}
