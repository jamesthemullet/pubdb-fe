"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type AdminUsersData,
  type EngagementBadge,
  normalizeAdminUsers,
} from "@/lib/normalizeAdminUsers";
import styles from "./AdminUsersView.module.css";

const PAGE_SIZE = 20;
// The backend caps `limit` at 100.
const FETCH_LIMIT = 100;

const EMPTY_DATA: AdminUsersData = {
  users: [],
  totals: {
    totalUsers: 0,
    signUpsLast7Days: 0,
    activeLast7Days: 0,
    rateLimitedLast30Days: 0,
  },
  nextCursor: null,
};

const ENGAGEMENT_LABELS: Record<EngagementBadge, string> = {
  "never-started": "Never started",
  "tried-and-left": "Tried and left",
  active: "Active",
  "hitting-limits": "Hitting limits",
};

const ENGAGEMENT_FILTERS: { key: EngagementBadge | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "never-started", label: ENGAGEMENT_LABELS["never-started"] },
  { key: "tried-and-left", label: ENGAGEMENT_LABELS["tried-and-left"] },
  { key: "active", label: ENGAGEMENT_LABELS.active },
  { key: "hitting-limits", label: ENGAGEMENT_LABELS["hitting-limits"] },
];

type SortKey = "displayName" | "signedUpAt" | "requestsLast7Days";

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Sorting and filtering happen client-side, so every backend page is needed.
async function fetchAllUsers(): Promise<AdminUsersData> {
  const users: AdminUsersData["users"] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;

  while (true) {
    const query = new URLSearchParams({ limit: String(FETCH_LIMIT) });
    if (cursor) query.set("cursor", cursor);

    const res = await fetch(`/api/admin/users?${query}`);
    if (!res.ok) throw new Error(`Failed to load users: ${res.status}`);
    const page = normalizeAdminUsers(await res.json());
    users.push(...page.users);

    cursor = page.nextCursor;
    if (!cursor || seenCursors.has(cursor)) return { ...page, users };
    seenCursors.add(cursor);
  }
}

export default function AdminUsersView(): React.JSX.Element {
  const [data, setData] = useState<AdminUsersData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [badgeFilter, setBadgeFilter] = useState<EngagementBadge | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("signedUpAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function fetchUsers(): Promise<void> {
      try {
        setError(null);
        setData(await fetchAllUsers());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        setLoading(false);
      }
    }
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return badgeFilter === "all"
      ? data.users
      : data.users.filter((user) => user.engagement === badgeFilter);
  }, [data.users, badgeFilter]);

  const sortedUsers = useMemo(() => {
    const sorted = [...filteredUsers].sort((a, b) => {
      if (sortKey === "displayName") {
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortKey === "requestsLast7Days") {
        return a.requestsLast7Days - b.requestsLast7Days;
      }
      return new Date(a.signedUpAt).getTime() - new Date(b.signedUpAt).getTime();
    });
    return sortDir === "desc" ? sorted.reverse() : sorted;
  }, [filteredUsers, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageUsers = sortedUsers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function handleSort(key: SortKey): void {
    if (key === sortKey) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  function handleFilterChange(next: EngagementBadge | "all"): void {
    setBadgeFilter(next);
    setPage(1);
  }

  if (loading) {
    return <div className={styles.loading}>Loading users…</div>;
  }

  if (error) {
    return <div className={styles.error}>{error}</div>;
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Users</h1>

      <div className={styles.statsRow}>
        <StatTile label="Users" value={data.totals.totalUsers} />
        <StatTile label="Sign-ups (7d)" value={data.totals.signUpsLast7Days} />
        <StatTile label="Active (7d)" value={data.totals.activeLast7Days} />
        <StatTile
          label="Rate-limited (30d)"
          value={data.totals.rateLimitedLast30Days}
        />
      </div>

      <div className={styles.filterBar}>
        <label className={styles.filterLabel} htmlFor="engagement-filter">
          Engagement
        </label>
        <select
          id="engagement-filter"
          className={styles.filterSelect}
          value={badgeFilter}
          onChange={(e) =>
            handleFilterChange(e.target.value as EngagementBadge | "all")
          }
        >
          {ENGAGEMENT_FILTERS.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {sortedUsers.length === 0 ? (
        <div className={styles.empty}>
          {data.users.length === 0
            ? "No users yet."
            : "No users match this filter."}
        </div>
      ) : (
        <>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <SortButton
                    label="User"
                    active={sortKey === "displayName"}
                    dir={sortDir}
                    onClick={() => handleSort("displayName")}
                  />
                </th>
                <th scope="col">
                  <SortButton
                    label="Signed up"
                    active={sortKey === "signedUpAt"}
                    dir={sortDir}
                    onClick={() => handleSort("signedUpAt")}
                  />
                </th>
                <th scope="col">Last active</th>
                <th scope="col">
                  <SortButton
                    label="Requests (7d)"
                    active={sortKey === "requestsLast7Days"}
                    dir={sortDir}
                    onClick={() => handleSort("requestsLast7Days")}
                  />
                </th>
                <th scope="col">Engagement</th>
              </tr>
            </thead>
            <tbody>
              {pageUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className={styles.userCell}>
                      <span className={styles.userName}>{user.displayName}</span>
                      {user.email && (
                        <span className={styles.userEmail}>{user.email}</span>
                      )}
                    </div>
                  </td>
                  <td>{formatDate(user.signedUpAt)}</td>
                  <td>{formatDate(user.lastActiveAt)}</td>
                  <td className={styles.colNum}>{user.requestsLast7Days}</td>
                  <td>
                    <span className={styles.badge} data-variant={user.engagement}>
                      {ENGAGEMENT_LABELS[user.engagement]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                type="button"
                className={styles.pageBtn}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              <span className={styles.pageInfo}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                className={styles.pageBtn}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatTile({
  label,
  value,
}: {
  label: string;
  value: number;
}): React.JSX.Element {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value.toLocaleString()}</span>
    </div>
  );
}

function SortButton({
  label,
  active,
  dir,
  onClick,
}: {
  label: string;
  active: boolean;
  dir: "asc" | "desc";
  onClick: () => void;
}): React.JSX.Element {
  return (
    <button type="button" className={styles.sortBtn} onClick={onClick}
      aria-label={`Sort by ${label}${
        active ? `, currently ${dir === "desc" ? "descending" : "ascending"}` : ""
      }`}
    >
      {label} {active && <span aria-hidden="true">{dir === "desc" ? "↓" : "↑"}</span>}
    </button>
  );
}
