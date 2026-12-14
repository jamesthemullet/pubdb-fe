import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

describe("GET /api/admin/users", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    process.env.API_URL = "https://api.example.com";
    process.env.TESTING_API_KEY = "test-key";
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("proxies to the admin users endpoint and returns a successful response", async () => {
    const payload = {
      data: {
        totals: {
          totalUsers: 1,
          signUpsLast7Days: 0,
          activeLast7Days: 1,
          rateLimitedLast30Days: 0,
        },
        users: [],
      },
    };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    const response = await GET(
      new Request("http://localhost/api/admin/users", {
        headers: { cookie: "auth-token=admin-token" },
      })
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/admin/users",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer admin-token" }),
      })
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
  });

  it("returns 403 when the backend rejects a non-admin caller", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 })
    );

    const response = await GET(new Request("http://localhost/api/admin/users"));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "Forbidden" });
  });

  it("returns 500 when the upstream fetch throws", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network failure"));

    const response = await GET(new Request("http://localhost/api/admin/users"));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Internal server error" });
  });
});
