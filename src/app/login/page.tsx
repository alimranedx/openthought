import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { isSupportedLocale, type Locale } from "@/i18n";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; lang?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/my-thoughts");
  }

  const { next, lang } = await searchParams;
  const locale: Locale = isSupportedLocale(lang) ? lang : "en";
  const isBn = locale === "bn";
  const safeNext = next && next.startsWith("/") ? next : "/my-thoughts";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader locale={locale} user={null} />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {isBn ? "ব্যক্তিগত ভাবনা লাইব্রেরি" : "User Panel"}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">
            {isBn ? "স্বাগতম" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isBn
              ? "আপনার ব্যক্তিগত ভাবনা, সংরক্ষিত পোস্ট এবং সংগ্রহ দেখতে সাইন ইন করুন।"
              : "Sign in to access your private thought library, saved posts, and collections."}
          </p>

          <AuthForm mode="login" nextPath={safeNext} locale={locale} />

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
