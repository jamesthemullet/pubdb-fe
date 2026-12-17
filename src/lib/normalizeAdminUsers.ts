export type EngagementBadge =
  | "never-started"
  | "tried-and-left"
  | "active"
  | "hitting-limits";

export type AdminUserSummary = {
  id: string;
  email: string;
  displayName: string;
  signedUpAt: string;
  lastActiveAt: string | null;
  requestsLast30Days: number;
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

function isAdminUserSummary(
  item: unknown
): item is Omit<AdminUserSummary, "lastActiveAt"> {
  if (typeof item !== "object" || item === null) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.email === "string" &&
    typeof obj.displayName === "string" &&
    typeof obj.signedUpAt === "string" &&
    typeof obj.requestsLast30Days === "number" &&
    isEngagementBadge(obj.engagement)
  );
}

function normalizeUsers(value: unknown): AdminUserSummary[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isAdminUserSummary).map((user) => {
    const raw = user as unknown as Record<string, unknown>;
    return {
      ...user,
      lastActiveAt:
        typeof raw.lastActiveAt === "string" ? raw.lastActiveAt : null,
    };
  });
}

function normalizeTotals(value: unknown): AdminUsersTotals {
  const fallback: AdminUsersTotals = {
    totalUsers: 0,
    signUpsLast7Days: 0,
    activeLast7Days: 0,
    rateLimitedLast30Days: 0,
  };
  if (typeof value !== "object" || value === null) return fallback;
  const obj = value as Record<string, unknown>;
  return {
    totalUsers:
      typeof obj.totalUsers === "number" ? obj.totalUsers : fallback.totalUsers,
    signUpsLast7Days:
      typeof obj.signUpsLast7Days === "number"
        ? obj.signUpsLast7Days
        : fallback.signUpsLast7Days,
    activeLast7Days:
      typeof obj.activeLast7Days === "number"
        ? obj.activeLast7Days
        : fallback.activeLast7Days,
    rateLimitedLast30Days:
      typeof obj.rateLimitedLast30Days === "number"
        ? obj.rateLimitedLast30Days
        : fallback.rateLimitedLast30Days,
  };
}

export function normalizeAdminUsers(payload: unknown): AdminUsersData {
  const fallback: AdminUsersData = {
    users: [],
    totals: normalizeTotals(undefined),
  };

  if (typeof payload !== "object" || payload === null) return fallback;
  const root = payload as Record<string, unknown>;
  const rawData = root.data;
  if (typeof rawData !== "object" || rawData === null) return fallback;
  const data = rawData as Record<string, unknown>;

  return {
    users: normalizeUsers(data.users),
    totals: normalizeTotals(data.totals),
  };
}
