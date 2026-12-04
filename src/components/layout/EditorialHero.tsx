import Image from "next/image";
import { HeroCaptureBar } from "@/components/capture/HeroCaptureBar";
import type { Locale } from "@/i18n";

interface EditorialHeroProps {
  isLoggedIn: boolean;
  locale: Locale;
  taglineEn?: string;
  taglineBn?: string;
}

/**
 * Illustrated Quiet Editorial hero banner featuring custom transparent PNG artwork
 * anchored cleanly around the centered thought-capture core.
 */
export function EditorialHero({
  isLoggedIn,
  locale,
  taglineEn,
  taglineBn,
}: EditorialHeroProps) {
  const isBn = locale === "bn";
  const headlineText = isBn
    ? taglineBn?.trim() || "প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।"
    : taglineEn?.trim() || "Every thought deserves a place.";

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[var(--bg-editorial-hero-from)] via-[var(--bg-editorial-hero-via)] to-[var(--bg-editorial-hero-to)] text-white transition-colors">
      {/* Subtle atmospheric lighting & soft radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.10),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 left-6 h-56 w-56 rounded-full bg-[#e6efe9]/12 blur-3xl lg:left-16"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-6 h-56 w-56 rounded-full bg-amber-200/12 blur-3xl lg:right-16"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-end gap-4 px-6 md:grid-cols-[170px_minmax(0,1fr)_170px] lg:grid-cols-[230px_minmax(0,1fr)_230px] xl:grid-cols-[260px_minmax(0,1fr)_260px]">
        {/* Left illustration: Writer with journal & fountain pen */}
        <div className="relative hidden justify-center self-end md:flex">
          <div className="relative w-40 lg:w-52 xl:w-60">
            <span
              aria-hidden="true"
              className="absolute -top-6 left-1 z-10 hidden items-center gap-1 rounded-full border border-white/20 bg-white/12 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs xl:inline-flex"
            >
              <span>✍️</span>
              <span>{isBn ? "ব্যক্তিগত খসড়া" : "Private drafts"}</span>
            </span>
            <Image
              src="/images/hero-writer.png"
              alt={
                isBn
                  ? "নোটবুক ও কলম হাতে ভাবনারত লেখিকা"
                  : "Smiling writer holding a notebook and pen"
              }
              width={780}
              height={746}
              loading="eager"
              className="h-auto w-full select-none object-contain drop-shadow-[0_10px_18px_rgba(24,20,16,0.22)]"
            />
          </div>
        </div>

        {/* Center focal column: notebook emblem + headline + capture bar */}
        <div className="mx-auto w-full max-w-xl self-center py-8 text-center sm:py-10 lg:py-12">
          <div className="mx-auto mb-2.5 flex flex-col items-center">
            <div className="w-20 sm:w-24">
              <Image
                src="/images/hero-notebook.png"
                alt={
                  isBn
                    ? "খোলা নোটবুক, কলম ও কাগজের উড়োজাহাজ"
                    : "Open journal with fountain pen and paper airplane"
                }
                width={704}
                height={584}
                loading="eager"
                className="h-auto w-full select-none object-contain drop-shadow-[0_8px_14px_rgba(24,20,16,0.22)]"
              />
            </div>
            <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-[11px] font-medium tracking-wide text-white/90 backdrop-blur-xs">
              <span aria-hidden="true" className="text-amber-200">
                ✦
              </span>
              <span>
                {isBn
                  ? "ব্যক্তিগত ভাবনার সংগ্রহশালা · বাংলা ও English"
                  : "Quiet Editorial Thought Library · EN & বাংলা"}
              </span>
            </span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.12]">
            {headlineText}
          </h1>

          <p className="mx-auto mt-3.5 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
            {isBn
              ? "অসমাপ্ত বাক্য, অনুভূতি ও উপলব্ধি ব্যক্তিগতভাবে সংরক্ষণ করুন এবং বাংলা ও ইংরেজিতে অর্থবহ ভাবনা আবিষ্কার করুন।"
              : "Discover words that capture what you feel, save unfinished sentences privately, and return whenever you are ready."}
          </p>

          <HeroCaptureBar isLoggedIn={isLoggedIn} locale={locale} />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/75">
            <span>{isBn ? "🔒 জন্মগতভাবে ব্যক্তিগত" : "🔒 Private by default"}</span>
            <span aria-hidden="true">·</span>
            <span>{isBn ? "📝 সংস্করণসহ সংরক্ষণ" : "📝 Versioned revisions"}</span>
            <span aria-hidden="true">·</span>
            <span>{isBn ? "🌐 বাংলা ও ইংরেজি" : "🌐 Bilingual EN / বাংলা"}</span>
          </div>
        </div>

        {/* Right illustration: Thinker with open book & lightbulb spark */}
        <div className="relative hidden justify-center self-end md:flex">
          <div className="relative w-44 lg:w-56 xl:w-64">
            <span
              aria-hidden="true"
              className="absolute -top-6 right-1 z-10 hidden items-center gap-1 rounded-full border border-white/20 bg-white/12 px-2.5 py-0.5 text-[10px] font-medium text-amber-100 backdrop-blur-xs xl:inline-flex"
            >
              <span>💡</span>
              <span>{isBn ? "নতুন উপলব্ধি" : "Fresh ideas"}</span>
            </span>
            <Image
              src="/images/hero-thinker.png"
              alt={
                isBn
                  ? "বই হাতে উজ্জ্বল ধারণার আলোসহ পাঠক"
                  : "Happy reader holding a book with a bright lightbulb idea"
              }
              width={829}
              height={700}
              loading="eager"
              className="h-auto w-full select-none object-contain drop-shadow-[0_10px_18px_rgba(24,20,16,0.22)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
