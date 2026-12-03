"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { Locale } from "@/i18n";

export interface HeaderCategoryLink {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
}

export interface HeaderUserSummary {
  id: string;
  displayName: string;
  username: string;
  roles: string[];
}

interface EditorialHeaderProps {
  locale?: Locale;
  categories?: HeaderCategoryLink[];
  user: HeaderUserSummary | null;
}

function LanguageSwitcherLinks({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function buildLangHref(targetLocale: Locale): string {
    const params = new URLSearchParams(searchParams.toString());
    if (targetLocale === "en") {
      params.delete("lang");
    } else {
      params.set("lang", targetLocale);
    }
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div className="inline-flex rounded-md border border-white/25 bg-white/10 p-0.5 text-[11px]">
      <Link
        href={buildLangHref("en")}
        className={`rounded px-2 py-0.5 ${
          locale === "en" ? "bg-white font-semibold text-[#2f2d2a]" : "text-white/85"
        }`}
      >
        EN
      </Link>
      <Link
        href={buildLangHref("bn")}
        className={`rounded px-2 py-0.5 ${
          locale === "bn" ? "bg-white font-semibold text-[#2f2d2a]" : "text-white/85"
        }`}
      >
        বাং
      </Link>
    </div>
  );
}

export function EditorialHeader({
  locale = "en",
  categories = [],
  user,
}: EditorialHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user?.roles.some(
    (r) => r === "admin" || r === "super_admin" || r === "moderator"
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navLinks = user
    ? [
        { href: "/my-thoughts", label: locale === "bn" ? "আমার ভাবনা" : "My Thoughts" },
        { href: "/saved", label: locale === "bn" ? "সংরক্ষিত" : "Saved" },
        { href: "/collections", label: locale === "bn" ? "সংগ্রহ" : "Collections" },
        { href: "/settings", label: locale === "bn" ? "সেটিংস" : "Settings" },
      ]
    : categories.slice(0, 4).map((cat) => ({
        href: `/?category=${cat.slug}${locale === "bn" ? "&lang=bn" : ""}`,
        label: locale === "bn" ? cat.nameBn : cat.nameEn,
      }));

  const showSignUpInsteadOfSignIn = pathname === "/login";

  return (
    <header className="bg-[#6e6a65] text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link
          href={locale === "bn" ? "/?lang=bn" : "/"}
          className="text-lg font-bold tracking-tight text-white"
        >
          OpenThought.
        </Link>

        <nav className="hidden items-center gap-5 text-[11px] font-medium uppercase tracking-[0.14em] text-white/85 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                pathname === link.href ? "text-white underline underline-offset-4" : "hover:text-white"
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={locale === "bn" ? "/search?lang=bn" : "/search"}
            aria-label="Search public thoughts"
            className="rounded-md px-2 py-1 text-xs text-white/85 hover:bg-white/10 hover:text-white"
          >
            {locale === "bn" ? "খুঁজুন" : "Search"}
          </Link>

          <Suspense
            fallback={
              <div className="inline-flex rounded-md border border-white/25 bg-white/10 px-3 py-1 text-[11px] text-white/85">
                EN / বাং
              </div>
            }
          >
            <LanguageSwitcherLinks locale={locale} />
          </Suspense>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/my-thoughts"
                className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] hover:bg-white/90"
              >
                {user.displayName} &rsaquo;
              </Link>
              {isAdmin && (
                <Link
                  href="/admin/dashboard"
                  className="rounded-md border border-white/30 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-md border border-white/25 px-2.5 py-1.5 text-xs text-white/85 hover:bg-white/10 disabled:opacity-50"
              >
                {loggingOut ? "..." : locale === "bn" ? "লগ আউট" : "Sign out"}
              </button>
            </div>
          ) : showSignUpInsteadOfSignIn ? (
            <Link
              href={locale === "bn" ? "/register?lang=bn" : "/register"}
              className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] hover:bg-white/90"
            >
              {locale === "bn" ? "নিবন্ধন ›" : "Sign Up ›"}
            </Link>
          ) : (
            <Link
              href={locale === "bn" ? "/login?lang=bn" : "/login"}
              className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] hover:bg-white/90"
            >
              {locale === "bn" ? "সাইন ইন ›" : "Sign In ›"}
            </Link>
          )}
        </div>
      </div>

      {/* Compact responsive navigation strip for mobile & tablet */}
      {navLinks.length > 0 && (
        <nav className="border-t border-white/15 px-6 py-2 lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-4 overflow-x-auto text-[11px] font-medium uppercase tracking-[0.12em] text-white/85">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 py-0.5 ${
                  pathname === link.href ? "text-white underline underline-offset-4" : "hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
