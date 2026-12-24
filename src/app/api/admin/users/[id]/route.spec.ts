import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("GET /api/admin/users/[id]", () => {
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

  it("proxies to the admin user detail endpoint for the given id", async () => {
    const payload = { data: { id: "u1", email: "alice@example.com" } };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(payload));

    const response = await GET(
      new Request("http://localhost/api/admin/users/u1", {
        headers: { cookie: "auth-token=admin-token" },
      }),
      { params: Promise.resolve({ id: "u1" }) }
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/admin/users/u1",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer admin-token" }),
      })
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
  });

  it("returns 404 when the backend can't find the user", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: "Not found" }, 404)
    );

    const response = await GET(new Request("http://localhost/api/admin/users/missing"), {
      params: Promise.resolve({ id: "missing" }),
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Not found" });
  });

  it("returns 500 when the upstream fetch throws", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network failure"));

    const response = await GET(new Request("http://localhost/api/admin/users/u1"), {
      params: Promise.resolve({ id: "u1" }),
    });

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Internal server error" });
  });
});
