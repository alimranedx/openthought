import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { getSystemSettings } from "@/features/admin/service";
import { isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string; lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/my-thoughts");
  }

  const [{ draft, lang }, settings] = await Promise.all([
    searchParams,
    getSystemSettings(),
  ]);
  const locale: Locale = isSupportedLocale(lang) ? lang : "en";
  const isBn = locale === "bn";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} user={null} />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {isBn ? "ডিফল্টভাবে ব্যক্তিগত" : "Private by Default"}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">
            {isBn ? "আপনার ভাবনা লাইব্রেরি শুরু করুন" : "Start your thought library"}
          </h1>
          {settings.allowPublicSignup ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {isBn
                  ? "আপনার প্রতিটি ভাবনা ব্যক্তিগত থাকবে যতক্ষণ না আপনি প্রকাশের জন্য জমা দেন।"
                  : "Every thought you save stays private unless you choose to submit it for review."}
              </p>

              <AuthForm mode="register" initialDraft={draft ?? ""} locale={locale} />
            </>
          ) : (
            <div className="mt-4 rounded-xl border border-border bg-subtle p-4 text-sm text-muted">
              {isBn
                ? "নতুন অ্যাকাউন্ট নিবন্ধন সাময়িকভাবে বন্ধ আছে। অনুগ্রহ করে পরে চেষ্টা করুন বা সাইন ইন করুন।"
                : "New account registrations are temporarily paused by the site administrator."}
            </div>
          )}

          <div className="mt-6 border-t border-border pt-4 text-center">
            <Link
              href={isBn ? "/?lang=bn" : "/"}
              className="text-xs text-muted hover:text-foreground"
            >
              {isBn ? "← হোমে ফিরে যান" : "← Back to OpenThought"}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
