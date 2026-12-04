"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PaginationBar } from "@/components/thought/PaginationBar";
import { formatUtcDate } from "@/lib/format-date";

export interface AdminUserItem {
  id: string;
  email: string;
  username: string;
  displayName: string;
  preferredLocale: string;
  isProfilePublic: boolean;
  status: string;
  createdAt: string;
  roles: string[];
  _count: {
    thoughts: number;
    collections: number;
    savedThoughts: number;
  };
}

interface AdminUsersManagerProps {
  currentAdminId: string;
  initialUsers: AdminUserItem[];
  initialPagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

/**
 * Registered user directory allowing admins to inspect contributions and manage account status.
 */
export function AdminUsersManager({
  currentAdminId,
  initialUsers,
  initialPagination,
}: AdminUsersManagerProps) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [pagination, setPagination] = useState(initialPagination);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "suspended">("");
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function refreshUsers(overrides?: {
    search?: string;
    status?: "" | "active" | "suspended";
    page?: number;
    pageSize?: number;
  }) {
    const nextSearch = overrides?.search !== undefined ? overrides.search : searchQuery;
    const nextStatus = overrides?.status !== undefined ? overrides.status : statusFilter;
    const nextPage = overrides?.page !== undefined ? overrides.page : pagination.page;
    const nextSize =
      overrides?.pageSize !== undefined ? overrides.pageSize : pagination.pageSize;

    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    if (nextStatus) params.set("status", nextStatus);
    params.set("page", String(nextPage));
    params.set("perPage", String(nextSize));

    const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        users: AdminUserItem[];
        pagination: AdminUsersManagerProps["initialPagination"];
      };
      setUsers(data.users);
      setPagination(data.pagination);
    }
  }

  async function handleToggleStatus(user: AdminUserItem) {
    setError(null);
    setUpdatingId(user.id);
    const nextStatus = user.status === "active" ? "suspended" : "active";

    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update user status.");
        return;
      }
      await refreshUsers();
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3.5">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void refreshUsers({ search: searchQuery, page: 1 });
            }
          }}
          placeholder="Search registered users by name, username, or email..."
          className="min-w-[220px] flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-accent"
        />

        <select
          aria-label="Filter users by account status"
          value={statusFilter}
          onChange={(e) => {
            const next = e.target.value as "" | "active" | "suspended";
            setStatusFilter(next);
            void refreshUsers({ status: next, page: 1 });
          }}
          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>

        <button
          type="button"
          onClick={() => void refreshUsers({ search: searchQuery, page: 1 })}
          className="rounded-lg bg-[#6e6a65] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Search
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-subtle text-[11px] uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Thoughts / Saved</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                  No matching registered users found.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isSelf = user.id === currentAdminId;
                return (
                  <tr key={user.id} className="hover:bg-subtle/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">
                        {user.displayName}{" "}
                        {isSelf && (
                          <span className="ml-1 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">
                            you
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted">
                        @{user.username} · {user.email} · {user.preferredLocale.toUpperCase()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-foreground">
                      {user._count.thoughts} thoughts · {user._count.collections} collections ·{" "}
                      {user._count.savedThoughts} saved
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {formatUtcDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          user.status === "active"
                            ? "bg-accent-soft text-accent"
                            : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf || updatingId === user.id}
                        onClick={() => void handleToggleStatus(user)}
                        className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {updatingId === user.id
                          ? "..."
                          : user.status === "active"
                            ? "Suspend"
                            : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalCount={pagination.totalCount}
        totalPages={pagination.totalPages}
        onPageChange={(nextPage) => void refreshUsers({ page: nextPage })}
        onPageSizeChange={(nextSize) =>
          void refreshUsers({ page: 1, pageSize: nextSize })
        }
      />
    </div>
  );
}
