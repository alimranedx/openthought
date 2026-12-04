"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

interface AdminShellProps {
  displayName: string;
  roles: string[];
  pendingCount?: number;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

const ADMIN_NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Overview", icon: "dashboard" as const },
  { href: "/admin/thoughts", label: "Thoughts", icon: "thoughts" as const },
  { href: "/admin/categories", label: "Categories", icon: "categories" as const },
  { href: "/admin/users", label: "Users", icon: "users" as const },
  { href: "/admin/settings", label: "Settings", icon: "settings" as const },
];

function SidebarIcon({ kind }: { kind: "dashboard" | "thoughts" | "categories" | "users" | "settings" }) {
  switch (kind) {
    case "dashboard":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9" y="2" width="5" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9" y="7.5" width="5" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "thoughts":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M3 3.5H13M3 7H13M3 10.5H9.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="12.5" cy="11.5" r="2" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "categories":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M2.5 4.25C2.5 3.56 3.06 3 3.75 3H6.75L8.25 4.75H12.25C12.94 4.75 13.5 5.31 13.5 6V11.75C13.5 12.44 12.94 13 12.25 13H3.75C3.06 13 2.5 12.44 2.5 11.75V4.25Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
      );
    case "users":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="6.25" cy="5.25" r="2.25" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M2.25 13C2.25 10.93 4.04 9.5 6.25 9.5C8.46 9.5 10.25 10.93 10.25 13"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="11.5" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.3" />
          <path
            d="M11.5 9.5C12.95 9.65 14 10.8 14 12.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="2.25" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M8 2V3.5M8 12.5V14M2 8H3.5M12.5 8H14M3.75 3.75L4.8 4.8M11.2 11.2L12.25 12.25M12.25 3.75L11.2 4.8M4.8 11.2L3.75 12.25"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

/**
 * Minimal left-sidebar layout shell for the OpenThought Admin Console.
 */
export function AdminShell({
  displayName,
  roles,
  pendingCount = 0,
  title,
  subtitle,
  actions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/v1/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function renderSidebarContent(isMobileDrawer: boolean) {
    const isMinimal = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col justify-between">
        <div>
          {/* Brand header */}
          <div className="flex h-14 items-center justify-between border-b border-border px-3.5">
            <Link
              href="/admin/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex min-w-0 items-center gap-2.5 font-semibold text-foreground"
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-bold text-white">
                OT
              </span>
              {!isMinimal && (
                <div className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-semibold">OpenThought</span>
                  <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                    Admin
                  </span>
                </div>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close admin menu"
                className="rounded-md p-1.5 text-muted hover:bg-subtle hover:text-foreground"
              >
                ✕
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand menu" : "Minimize menu"}
                className="hidden rounded-md p-1 text-xs text-muted hover:bg-subtle hover:text-foreground md:inline-flex"
              >
                {collapsed ? "›" : "‹"}
              </button>
            )}
          </div>

          {/* Navigation links */}
          <nav aria-label="Admin sidebar navigation" className="space-y-1 px-2.5 py-4">
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isMinimal ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-subtle hover:text-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0">
                      <SidebarIcon kind={item.icon} />
                    </span>
                    {!isMinimal && <span className="truncate">{item.label}</span>}
                  </span>

                  {!isMinimal && item.href === "/admin/thoughts" && pendingCount > 0 && (
                    <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom utilities */}
        <div className="space-y-2 border-t border-border p-3">
          <Link
            href="/"
            title={isMinimal ? "Public Site" : undefined}
            className={`flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground ${
              isMinimal ? "justify-center" : ""
            }`}
          >
            <span aria-hidden="true">↗</span>
            {!isMinimal && <span>Public Site</span>}
          </Link>

          {!isMinimal && (
            <div className="rounded-lg bg-subtle/70 px-2.5 py-2 text-[11px]">
              <p className="truncate font-medium text-foreground">{displayName}</p>
              <p className="truncate text-[10px] uppercase tracking-wider text-muted">
                {roles[0] ?? "admin"}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            title={isMinimal ? "Sign out" : undefined}
            className={`flex w-full items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground disabled:opacity-50 ${
              isMinimal ? "justify-center" : ""
            }`}
          >
            <span aria-hidden="true">⎋</span>
            {!isMinimal && <span>{signingOut ? "Signing out..." : "Sign out"}</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop minimal sticky left sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-screen md:flex-col ${
          collapsed ? "w-[68px]" : "w-56"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-surface shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main workspace area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted hover:bg-subtle hover:text-foreground md:hidden"
            >
              ☰
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
