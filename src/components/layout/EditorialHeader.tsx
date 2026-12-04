"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ThemeToggleButton } from "@/components/ui/ThemeToggle";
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
        { href: "/groups", label: locale === "bn" ? "গ্রুপ" : "Groups" },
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
    <header className="border-b border-white/10 bg-[var(--bg-editorial-header)] text-white transition-colors">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
        <Link
          href={locale === "bn" ? "/?lang=bn" : "/"}
          className="group inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/12 text-amber-200 transition-transform group-hover:scale-105"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1.75L9.45 5.55L13.25 7L9.45 8.45L8 12.25L6.55 8.45L2.75 7L6.55 5.55L8 1.75Z"
                fill="currentColor"
              />
              <circle cx="12.5" cy="3.25" r="1" fill="currentColor" fillOpacity="0.75" />
            </svg>
          </span>
          <span>OpenThought.</span>
        </Link>

        <nav className="hidden items-center gap-2 text-[11px] font-medium uppercase tracking-[0.13em] text-white/85 md:flex lg:gap-3">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  isActive
                    ? "bg-white/18 text-white"
                    : "hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={locale === "bn" ? "/search?lang=bn" : "/search"}
            aria-label="Search public thoughts"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-xs text-white/90 transition-colors hover:bg-white/16 hover:text-white"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="opacity-80"
            >
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M10.5 10.5L13.5 13.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span>{locale === "bn" ? "খুঁজুন" : "Search"}</span>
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

          <ThemeToggleButton locale={locale} />

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/my-thoughts"
                className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] shadow-2xs transition-opacity hover:opacity-95"
              >
                {user.displayName} &rsaquo;
              </Link>
              {isAdmin && (
                <Link
                  href="/admin/dashboard"
                  className="rounded-lg border border-white/30 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border border-white/25 px-2.5 py-1.5 text-xs text-white/85 transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                {loggingOut ? "..." : locale === "bn" ? "লগ আউট" : "Sign out"}
              </button>
            </div>
          ) : showSignUpInsteadOfSignIn ? (
            <Link
              href={locale === "bn" ? "/register?lang=bn" : "/register"}
              className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] shadow-2xs transition-opacity hover:opacity-95"
            >
              {locale === "bn" ? "নিবন্ধন ›" : "Sign Up ›"}
            </Link>
          ) : (
            <Link
              href={locale === "bn" ? "/login?lang=bn" : "/login"}
              className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] shadow-2xs transition-opacity hover:opacity-95"
            >
              {locale === "bn" ? "সাইন ইন ›" : "Sign In ›"}
            </Link>
          )}
        </div>
      </div>

      {/* Compact responsive navigation strip for mobile & small screens */}
      {navLinks.length > 0 && (
        <nav className="border-t border-white/12 px-6 py-2 md:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto text-[11px] font-medium uppercase tracking-[0.12em] text-white/85">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 rounded-full px-2.5 py-0.5 ${
                  pathname === link.href
                    ? "bg-white/18 text-white"
                    : "hover:bg-white/10 hover:text-white"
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
