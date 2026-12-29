export type EngagementBadge =
  | "never-started"
  | "tried-and-left"
  | "active"
  | "hitting-limits";

export type AdminUserSummary = {
  id: string;
  email: string | null;
  displayName: string;
  signedUpAt: string;
  lastActiveAt: string | null;
  requestsLast7Days: number;
  engagement: EngagementBadge;
};

export type AdminUsersTotals = {
  totalUsers: number;
  signUpsLast7Days: number;
  activeLast7Days: number;
  rateLimitedLast30Days: number;
};

export type AdminUsersData = {
  users: AdminUserSummary[];
  totals: AdminUsersTotals;
  nextCursor: string | null;
};

const ENGAGEMENT_BADGES: EngagementBadge[] = [
  "never-started",
  "tried-and-left",
  "active",
  "hitting-limits",
];

export function isEngagementBadge(value: unknown): value is EngagementBadge {
  return (
    typeof value === "string" &&
    ENGAGEMENT_BADGES.includes(value as EngagementBadge)
  );
}

// Both username and email are nullable in the backend.
export function adminDisplayName(username: unknown, email: unknown): string {
  if (typeof username === "string" && username) return username;
  if (typeof email === "string" && email) return email;
  return "Unnamed user";
}

function normalizeUser(item: unknown): AdminUserSummary[] {
  if (typeof item !== "object" || item === null) return [];
  const obj = item as Record<string, unknown>;
  if (
    typeof obj.id !== "string" ||
    typeof obj.createdAt !== "string" ||
    typeof obj.requestsLast7Days !== "number" ||
    !isEngagementBadge(obj.engagementLabel)
  ) {
    return [];
  }
  return [
    {
      id: obj.id,
      email: typeof obj.email === "string" ? obj.email : null,
      displayName: adminDisplayName(obj.username, obj.email),
      signedUpAt: obj.createdAt,
      lastActiveAt: typeof obj.lastUsed === "string" ? obj.lastUsed : null,
      requestsLast7Days: obj.requestsLast7Days,
      engagement: obj.engagementLabel,
    },
  ];
}

function toCount(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

function normalizeTotals(value: unknown): AdminUsersTotals {
  const obj =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  return {
    totalUsers: toCount(obj.userCount),
    signUpsLast7Days: toCount(obj.signupsLast7Days),
    activeLast7Days: toCount(obj.activeUsersLast7Days),
    rateLimitedLast30Days: toCount(obj.rateLimitedUsersLast30Days),
  };
}

export function normalizeAdminUsers(payload: unknown): AdminUsersData {
  const root =
    typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};

  return {
    users: Array.isArray(root.users) ? root.users.flatMap(normalizeUser) : [],
    totals: normalizeTotals(root.totals),
    nextCursor: typeof root.nextCursor === "string" ? root.nextCursor : null,
  };
}
