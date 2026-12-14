import { describe, expect, it } from "vitest";
import { normalizeAdminUsers } from "./normalizeAdminUsers";

const VALID_USER = {
  id: "u1",
  email: "alice@example.com",
  displayName: "Alice",
  signedUpAt: "2026-01-01T00:00:00.000Z",
  lastActiveAt: "2026-02-01T00:00:00.000Z",
  requestsLast30Days: 42,
  engagement: "active",
};

describe("normalizeAdminUsers", () => {
  it("returns an empty fallback for a non-object payload", () => {
    expect(normalizeAdminUsers(null)).toEqual({
      users: [],
      totals: {
        totalUsers: 0,
        signUpsLast7Days: 0,
        activeLast7Days: 0,
        rateLimitedLast30Days: 0,
      },
    });
    expect(normalizeAdminUsers("nope")).toEqual({
      users: [],
      totals: {
        totalUsers: 0,
        signUpsLast7Days: 0,
        activeLast7Days: 0,
        rateLimitedLast30Days: 0,
      },
    });
  });

  it("returns the empty fallback when payload.data is missing", () => {
    expect(normalizeAdminUsers({})).toEqual({
      users: [],
      totals: {
        totalUsers: 0,
        signUpsLast7Days: 0,
        activeLast7Days: 0,
        rateLimitedLast30Days: 0,
      },
    });
  });

  it("parses a well-formed payload", () => {
    const result = normalizeAdminUsers({
      data: {
        totals: {
          totalUsers: 10,
          signUpsLast7Days: 2,
          activeLast7Days: 5,
          rateLimitedLast30Days: 1,
        },
        users: [VALID_USER],
      },
    });

    expect(result).toEqual({
      totals: {
        totalUsers: 10,
        signUpsLast7Days: 2,
        activeLast7Days: 5,
        rateLimitedLast30Days: 1,
      },
      users: [VALID_USER],
    });
  });

  it("drops users missing required fields or with an unknown engagement value", () => {
    const result = normalizeAdminUsers({
      data: {
        totals: {},
        users: [
          VALID_USER,
          { ...VALID_USER, id: "u2", engagement: "super-fan" },
          { ...VALID_USER, id: "u3", email: undefined },
          "not an object",
        ],
      },
    });

    expect(result.users).toEqual([VALID_USER]);
  });

  it("defaults lastActiveAt to null when it isn't a string", () => {
    const result = normalizeAdminUsers({
      data: {
        totals: {},
        users: [{ ...VALID_USER, lastActiveAt: undefined }],
      },
    });

    expect(result.users[0].lastActiveAt).toBeNull();
  });

  it("falls back to zero for any missing totals field", () => {
    const result = normalizeAdminUsers({
      data: { totals: { totalUsers: 5 }, users: [] },
    });

    expect(result.totals).toEqual({
      totalUsers: 5,
      signUpsLast7Days: 0,
      activeLast7Days: 0,
      rateLimitedLast30Days: 0,
    });
  });
});
