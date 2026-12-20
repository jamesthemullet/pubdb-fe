import { type EngagementBadge, isEngagementBadge } from "./normalizeAdminUsers";

export type AdminApiKeySummary = {
  id: string;
  name: string;
  keyPrefix: string;
  tier: string;
  isActive: boolean;
  createdAt: string;
  lastUsed: string | null;
  usageCount: number;
};

export type AdminEndpointBreakdownRow = {
  method: string;
  path: string;
  statusCode: number;
  count: number;
};

export type AdminDailyRequestPoint = {
  date: string;
  count: number;
};

export type AdminUserDetail = {
  id: string;
  email: string;
  displayName: string;
  signedUpAt: string;
  lastActiveAt: string | null;
  engagement: EngagementBadge;
  requestsLast30Days: number;
  keys: AdminApiKeySummary[];
  breakdown: AdminEndpointBreakdownRow[];
  dailyRequests: AdminDailyRequestPoint[];
};

function isAdminApiKeySummary(
  item: unknown
): item is Omit<AdminApiKeySummary, "lastUsed"> {
  if (typeof item !== "object" || item === null) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.name === "string" &&
    typeof obj.keyPrefix === "string" &&
    typeof obj.tier === "string" &&
    typeof obj.isActive === "boolean" &&
    typeof obj.createdAt === "string" &&
    typeof obj.usageCount === "number"
  );
}

function normalizeKeys(value: unknown): AdminApiKeySummary[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isAdminApiKeySummary).map((key) => {
    const raw = key as unknown as Record<string, unknown>;
    return {
      ...key,
      lastUsed: typeof raw.lastUsed === "string" ? raw.lastUsed : null,
    };
  });
}

function isBreakdownRow(item: unknown): item is AdminEndpointBreakdownRow {
  if (typeof item !== "object" || item === null) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.method === "string" &&
    typeof obj.path === "string" &&
    typeof obj.statusCode === "number" &&
    typeof obj.count === "number"
  );
}

function normalizeBreakdown(value: unknown): AdminEndpointBreakdownRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isBreakdownRow);
}

function isDailyRequestPoint(item: unknown): item is AdminDailyRequestPoint {
  if (typeof item !== "object" || item === null) return false;
  const obj = item as Record<string, unknown>;
  return typeof obj.date === "string" && typeof obj.count === "number";
}

function normalizeDailyRequests(value: unknown): AdminDailyRequestPoint[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isDailyRequestPoint);
}

export function normalizeAdminUserDetail(payload: unknown): AdminUserDetail | null {
  if (typeof payload !== "object" || payload === null) return null;
  const root = payload as Record<string, unknown>;
  const rawData = root.data;
  if (typeof rawData !== "object" || rawData === null) return null;
  const data = rawData as Record<string, unknown>;

  if (
    typeof data.id !== "string" ||
    typeof data.email !== "string" ||
    typeof data.displayName !== "string" ||
    typeof data.signedUpAt !== "string" ||
    typeof data.requestsLast30Days !== "number" ||
    !isEngagementBadge(data.engagement)
  ) {
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    displayName: data.displayName,
    signedUpAt: data.signedUpAt,
    lastActiveAt: typeof data.lastActiveAt === "string" ? data.lastActiveAt : null,
    engagement: data.engagement,
    requestsLast30Days: data.requestsLast30Days,
    keys: normalizeKeys(data.keys),
    breakdown: normalizeBreakdown(data.breakdown),
    dailyRequests: normalizeDailyRequests(data.dailyRequests),
  };
}
