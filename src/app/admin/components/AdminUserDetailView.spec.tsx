import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminUserDetailView from "./AdminUserDetailView";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const SAMPLE_PAYLOAD = {
  data: {
    id: "u1",
    email: "alice@example.com",
    displayName: "Alice",
    signedUpAt: "2026-01-01T00:00:00.000Z",
    lastActiveAt: "2026-02-01T00:00:00.000Z",
    engagement: "active",
    requestsLast30Days: 120,
    keys: [
      {
        id: "k1",
        name: "Prod key",
        keyPrefix: "pk_live_",
        tier: "DEVELOPER",
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        lastUsed: "2026-02-01T00:00:00.000Z",
        usageCount: 10,
      },
    ],
    breakdown: [{ method: "GET", path: "/pubs", statusCode: 200, count: 50 }],
    dailyRequests: [{ date: "2026-02-01", count: 12 }],
  },
};

function mockFetch(response: Response): void {
  global.fetch = vi.fn().mockResolvedValue(response) as unknown as typeof fetch;
}

describe("AdminUserDetailView", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the profile, keys and breakdown once data loads", async () => {
    mockFetch(jsonResponse(SAMPLE_PAYLOAD));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("Prod key")).toBeInTheDocument();
    expect(screen.getByText("/pubs")).toBeInTheDocument();
  });

  it("fetches the detail endpoint for the given user id", async () => {
    mockFetch(jsonResponse(SAMPLE_PAYLOAD));

    render(<AdminUserDetailView userId="u1" />);
    await screen.findByText("Alice");

    expect(global.fetch).toHaveBeenCalledWith("/api/admin/users/u1");
  });

  it("shows empty states when there are no keys or breakdown rows", async () => {
    mockFetch(
      jsonResponse({
        data: { ...SAMPLE_PAYLOAD.data, keys: [], breakdown: [], dailyRequests: [] },
      })
    );

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText("No API keys.")).toBeInTheDocument();
    expect(screen.getAllByText("No requests yet.")).toHaveLength(2);
  });

  it("shows an error message when the request fails", async () => {
    mockFetch(jsonResponse({ error: "nope" }, 500));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText(/Failed to load user/)).toBeInTheDocument();
  });

  it("shows an error message when the payload can't be normalized", async () => {
    mockFetch(jsonResponse({ data: { id: "u1" } }));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText(/Failed to load user/)).toBeInTheDocument();
  });
});
