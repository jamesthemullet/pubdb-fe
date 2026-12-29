import { describe, expect, it } from "vitest";
import { normalizeAdminUserDetail } from "./normalizeAdminUserDetail";

const KEY = {
  id: "k1",
  name: "Prod key",
  keyPrefix: "pk_live_",
  tier: "DEVELOPER",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  lastUsed: "2026-02-01T00:00:00.000Z",
  usageCount: 10,
};

const ROW = { endpoint: "/pubs", method: "GET", statusCode: 200, count: 50 };

const PAYLOAD = {
  profile: {
    id: "u1",
    username: "alice",
    email: "alice@example.com",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  engagementLabel: "active",
  keys: [KEY],
  endpointBreakdown: [ROW],
  dailyRequestCounts: [
    { date: "2026-01-31", count: 8 },
    { date: "2026-02-01", count: 12 },
  ],
};

describe("normalizeAdminUserDetail", () => {
  it.each([null, "nope", {}, { profile: { id: "u1" } }])(
    "returns null for %j",
    (payload) => {
      expect(normalizeAdminUserDetail(payload)).toBeNull();
    }
  );

  it("maps the backend payload", () => {
    expect(normalizeAdminUserDetail(PAYLOAD)).toEqual({
      id: "u1",
      email: "alice@example.com",
      displayName: "alice",
      signedUpAt: "2026-01-01T00:00:00.000Z",
      lastActiveAt: "2026-02-01T00:00:00.000Z",
      engagement: "active",
      requestsLast30Days: 20,
      keys: [KEY],
      breakdown: [{ method: "GET", path: "/pubs", statusCode: 200, count: 50 }],
      dailyRequests: PAYLOAD.dailyRequestCounts,
    });
  });

  it("uses the most recent lastUsed across keys as lastActiveAt", () => {
    const newest = "2026-03-01T00:00:00.000Z";
    const result = normalizeAdminUserDetail({
      ...PAYLOAD,
      keys: [
        { ...KEY, lastUsed: null },
        { ...KEY, lastUsed: newest },
        KEY,
      ],
    });

    expect(result?.lastActiveAt).toBe(newest);
  });

  it("falls back to the email when username is null", () => {
    const result = normalizeAdminUserDetail({
      ...PAYLOAD,
      profile: { ...PAYLOAD.profile, username: null },
    });

    expect(result?.displayName).toBe("alice@example.com");
  });

  it("sets engagement to null when the label is missing or unknown", () => {
    for (const engagementLabel of [undefined, "super-fan"]) {
      const result = normalizeAdminUserDetail({ ...PAYLOAD, engagementLabel });
      expect(result?.engagement).toBeNull();
    }
  });

  it("drops malformed keys, breakdown rows and daily points", () => {
    const result = normalizeAdminUserDetail({
      ...PAYLOAD,
      keys: [KEY, { ...KEY, name: undefined }, "nope"],
      endpointBreakdown: [ROW, { ...ROW, statusCode: "200" }, "nope"],
      dailyRequestCounts: [
        { date: "2026-02-01", count: 12 },
        { date: "2026-02-02" },
        "nope",
      ],
    });

    expect(result?.keys).toHaveLength(1);
    expect(result?.breakdown).toHaveLength(1);
    expect(result?.dailyRequests).toHaveLength(1);
  });

  it("falls back to empty arrays when the lists are missing", () => {
    expect(normalizeAdminUserDetail({ profile: PAYLOAD.profile })).toMatchObject({
      keys: [],
      breakdown: [],
      dailyRequests: [],
      requestsLast30Days: 0,
      lastActiveAt: null,
    });
  });
});
