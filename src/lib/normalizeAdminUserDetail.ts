import {
  adminDisplayName,
  type EngagementBadge,
  isEngagementBadge,
} from "./normalizeAdminUsers";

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
  email: string | null;
  displayName: string;
  signedUpAt: string;
  lastActiveAt: string | null;
  engagement: EngagementBadge | null;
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

function normalizeBreakdownRow(item: unknown): AdminEndpointBreakdownRow[] {
  if (typeof item !== "object" || item === null) return [];
  const obj = item as Record<string, unknown>;
  if (
    typeof obj.method !== "string" ||
    typeof obj.endpoint !== "string" ||
    typeof obj.statusCode !== "number" ||
    typeof obj.count !== "number"
  ) {
    return [];
  }
  return [
    {
      method: obj.method,
      path: obj.endpoint,
      statusCode: obj.statusCode,
      count: obj.count,
    },
  ];
}

function normalizeBreakdown(value: unknown): AdminEndpointBreakdownRow[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(normalizeBreakdownRow);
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

function latestLastUsed(keys: AdminApiKeySummary[]): string | null {
  return keys.reduce<string | null>(
    (latest, { lastUsed }) =>
      lastUsed && (!latest || new Date(lastUsed) > new Date(latest))
        ? lastUsed
        : latest,
    null
  );
}

export function normalizeAdminUserDetail(payload: unknown): AdminUserDetail | null {
  if (typeof payload !== "object" || payload === null) return null;
  const root = payload as Record<string, unknown>;
  if (typeof root.profile !== "object" || root.profile === null) return null;
  const profile = root.profile as Record<string, unknown>;

  if (typeof profile.id !== "string" || typeof profile.createdAt !== "string") {
    return null;
  }

  const keys = normalizeKeys(root.keys);
  const dailyRequests = normalizeDailyRequests(root.dailyRequestCounts);

  return {
    id: profile.id,
    email: typeof profile.email === "string" ? profile.email : null,
    displayName: adminDisplayName(profile.username, profile.email),
    signedUpAt: profile.createdAt,
    lastActiveAt: latestLastUsed(keys),
    engagement: isEngagementBadge(root.engagementLabel) ? root.engagementLabel : null,
    requestsLast30Days: dailyRequests.reduce((sum, day) => sum + day.count, 0),
    keys,
    breakdown: normalizeBreakdown(root.endpointBreakdown),
    dailyRequests,
  };
}
