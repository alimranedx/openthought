"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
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
  compact?: boolean;
}

export function EditorialHeader({
  locale = "en",
  categories = [],
  user,
}: EditorialHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user?.roles.some((r) => r === "admin" || r === "super_admin" || r === "moderator");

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

  return (
    <header className="bg-[#6e6a65] text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href={locale === "bn" ? "/?lang=bn" : "/"} className="text-lg font-bold tracking-tight">
            OpenThought.
          </Link>
          <span className="hidden text-xs text-white/75 sm:inline">openthought.com</span>
        </div>

        <nav className="hidden items-center gap-5 text-[11px] font-medium uppercase tracking-[0.14em] text-white/85 lg:flex">
          {user ? (
            <>
              <Link
                href="/my-thoughts"
                className={pathname === "/my-thoughts" ? "text-white underline underline-offset-4" : "hover:text-white"}
              >
                {locale === "bn" ? "আমার ভাবনা" : "My Thoughts"}
              </Link>
              <Link
                href="/saved"
                className={pathname === "/saved" ? "text-white underline underline-offset-4" : "hover:text-white"}
              >
                {locale === "bn" ? "সংরক্ষিত" : "Saved"}
              </Link>
              <Link
                href="/collections"
                className={pathname === "/collections" ? "text-white underline underline-offset-4" : "hover:text-white"}
              >
                {locale === "bn" ? "সংগ্রহ" : "Collections"}
              </Link>
              <Link
                href="/settings"
                className={pathname === "/settings" ? "text-white underline underline-offset-4" : "hover:text-white"}
              >
                {locale === "bn" ? "সেটিংস" : "Settings"}
              </Link>
            </>
          ) : (
            categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/?category=${cat.slug}${locale === "bn" ? "&lang=bn" : ""}`}
                className="hover:text-white"
              >
                {locale === "bn" ? cat.nameBn : cat.nameEn}
              </Link>
            ))
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/search"
            aria-label="Search public thoughts"
            className="rounded-md px-2 py-1 text-xs text-white/85 hover:bg-white/10 hover:text-white"
          >
            Search
          </Link>

          <div className="inline-flex rounded-md border border-white/25 bg-white/10 p-0.5 text-[11px]">
            <Link
              href={pathname === "/" ? "/" : `${pathname}?lang=en`}
              className={`rounded px-2 py-0.5 ${
                locale === "en" ? "bg-white text-[#2f2d2a] font-semibold" : "text-white/85"
              }`}
            >
              EN
            </Link>
            <Link
              href={pathname === "/" ? "/?lang=bn" : `${pathname}?lang=bn`}
              className={`rounded px-2 py-0.5 ${
                locale === "bn" ? "bg-white text-[#2f2d2a] font-semibold" : "text-white/85"
              }`}
            >
              বাং
            </Link>
          </div>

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
                {loggingOut ? "..." : "Sign out"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2f2d2a] hover:bg-white/90"
            >
              {locale === "bn" ? "সাইন ইন ›" : "Sign In ›"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
