import { describe, expect, it } from "vitest";
import { normalizeAdminUsers } from "./normalizeAdminUsers";

const BACKEND_USER = {
  id: "u1",
  username: "alice",
  email: "alice@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastUsed: "2026-02-01T00:00:00.000Z",
  totalRequests: 100,
  requestsLast7Days: 42,
  engagementLabel: "active",
};

const NORMALIZED_USER = {
  id: "u1",
  email: "alice@example.com",
  displayName: "alice",
  signedUpAt: "2026-01-01T00:00:00.000Z",
  lastActiveAt: "2026-02-01T00:00:00.000Z",
  requestsLast7Days: 42,
  engagement: "active",
};

const EMPTY = {
  users: [],
  totals: {
    totalUsers: 0,
    signUpsLast7Days: 0,
    activeLast7Days: 0,
    rateLimitedLast30Days: 0,
  },
  nextCursor: null,
};

describe("normalizeAdminUsers", () => {
  it.each([null, "nope", {}])("returns an empty fallback for %j", (payload) => {
    expect(normalizeAdminUsers(payload)).toEqual(EMPTY);
  });

  it("maps the backend payload", () => {
    const result = normalizeAdminUsers({
      totals: {
        userCount: 10,
        signupsLast7Days: 2,
        activeUsersLast7Days: 5,
        rateLimitedUsersLast30Days: 1,
      },
      users: [BACKEND_USER],
      nextCursor: "MTAw",
    });

    expect(result).toEqual({
      totals: {
        totalUsers: 10,
        signUpsLast7Days: 2,
        activeLast7Days: 5,
        rateLimitedLast30Days: 1,
      },
      users: [NORMALIZED_USER],
      nextCursor: "MTAw",
    });
  });

  it("drops users missing required fields or with an unknown label", () => {
    const result = normalizeAdminUsers({
      users: [
        BACKEND_USER,
        { ...BACKEND_USER, id: "u2", engagementLabel: "super-fan" },
        { ...BACKEND_USER, id: "u3", createdAt: undefined },
        "not an object",
      ],
    });

    expect(result.users).toEqual([NORMALIZED_USER]);
  });

  it("keeps users with a null username, email or lastUsed", () => {
    const result = normalizeAdminUsers({
      users: [
        { ...BACKEND_USER, username: null, lastUsed: null },
        { ...BACKEND_USER, username: null, email: null },
      ],
    });

    expect(result.users[0]).toMatchObject({
      displayName: "alice@example.com",
      lastActiveAt: null,
    });
    expect(result.users[1]).toMatchObject({
      displayName: "Unnamed user",
      email: null,
    });
  });

  it("falls back to zero for any missing totals field", () => {
    expect(normalizeAdminUsers({ totals: { userCount: 5 } }).totals).toEqual({
      ...EMPTY.totals,
      totalUsers: 5,
    });
  });
});
