import { describe, expect, it } from "vitest";
import { normalizeAdminUserDetail } from "./normalizeAdminUserDetail";

const VALID_KEY = {
  id: "k1",
  name: "Prod key",
  keyPrefix: "pk_live_",
  tier: "DEVELOPER",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  lastUsed: "2026-02-01T00:00:00.000Z",
  usageCount: 10,
};

const VALID_BREAKDOWN_ROW = {
  method: "GET",
  path: "/pubs",
  statusCode: 200,
  count: 50,
};

const VALID_DAILY_POINT = { date: "2026-02-01", count: 12 };

const VALID_USER_DETAIL = {
  id: "u1",
  email: "alice@example.com",
  displayName: "Alice",
  signedUpAt: "2026-01-01T00:00:00.000Z",
  lastActiveAt: "2026-02-01T00:00:00.000Z",
  engagement: "active",
  requestsLast30Days: 120,
  keys: [VALID_KEY],
  breakdown: [VALID_BREAKDOWN_ROW],
  dailyRequests: [VALID_DAILY_POINT],
};

describe("normalizeAdminUserDetail", () => {
  it("returns null for a non-object payload", () => {
    expect(normalizeAdminUserDetail(null)).toBeNull();
    expect(normalizeAdminUserDetail("nope")).toBeNull();
  });

  it("returns null when payload.data is missing", () => {
    expect(normalizeAdminUserDetail({})).toBeNull();
  });

  it("returns null when a required field is missing or engagement is unknown", () => {
    expect(
      normalizeAdminUserDetail({ data: { ...VALID_USER_DETAIL, email: undefined } })
    ).toBeNull();
    expect(
      normalizeAdminUserDetail({
        data: { ...VALID_USER_DETAIL, engagement: "super-fan" },
      })
    ).toBeNull();
  });

  it("parses a well-formed payload", () => {
    const result = normalizeAdminUserDetail({ data: VALID_USER_DETAIL });

    expect(result).toEqual(VALID_USER_DETAIL);
  });

  it("defaults lastActiveAt to null when it isn't a string", () => {
    const result = normalizeAdminUserDetail({
      data: { ...VALID_USER_DETAIL, lastActiveAt: undefined },
    });

    expect(result?.lastActiveAt).toBeNull();
  });

  it("drops keys missing required fields and defaults lastUsed to null", () => {
    const result = normalizeAdminUserDetail({
      data: {
        ...VALID_USER_DETAIL,
        keys: [VALID_KEY, { ...VALID_KEY, id: "k2", name: undefined }, "nope"],
      },
    });

    expect(result?.keys).toEqual([VALID_KEY]);

    const noLastUsed = normalizeAdminUserDetail({
      data: {
        ...VALID_USER_DETAIL,
        keys: [{ ...VALID_KEY, lastUsed: undefined }],
      },
    });
    expect(noLastUsed?.keys[0].lastUsed).toBeNull();
  });

  it("drops breakdown rows missing required fields", () => {
    const result = normalizeAdminUserDetail({
      data: {
        ...VALID_USER_DETAIL,
        breakdown: [
          VALID_BREAKDOWN_ROW,
          { ...VALID_BREAKDOWN_ROW, statusCode: "200" },
          "nope",
        ],
      },
    });

    expect(result?.breakdown).toEqual([VALID_BREAKDOWN_ROW]);
  });

  it("drops daily request points missing required fields", () => {
    const result = normalizeAdminUserDetail({
      data: {
        ...VALID_USER_DETAIL,
        dailyRequests: [VALID_DAILY_POINT, { date: "2026-02-02" }, "nope"],
      },
    });

    expect(result?.dailyRequests).toEqual([VALID_DAILY_POINT]);
  });

  it("falls back to empty arrays when keys, breakdown or dailyRequests aren't arrays", () => {
    const result = normalizeAdminUserDetail({
      data: {
        ...VALID_USER_DETAIL,
        keys: undefined,
        breakdown: undefined,
        dailyRequests: undefined,
      },
    });

    expect(result?.keys).toEqual([]);
    expect(result?.breakdown).toEqual([]);
    expect(result?.dailyRequests).toEqual([]);
  });
});
