import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminUserDetailView from "./AdminUserDetailView";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Mirrors the backend's AdminUserDetail (pub-api src/queries/adminUserDetail.ts).
const SAMPLE_PAYLOAD = {
  profile: {
    id: "u1",
    username: "Alice",
    email: "alice@example.com",
    emailVerified: true,
    subscriptionTier: "DEVELOPER",
    subscriptionStatus: "ACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  engagementLabel: "hitting-limits",
  keys: [
    {
      id: "k1",
      name: "Prod key",
      keyPrefix: "pk_live_",
      tier: "DEVELOPER",
      keyStatus: "ACTIVE",
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      lastUsed: "2026-02-01T00:00:00.000Z",
      usageCount: 10,
    },
  ],
  endpointBreakdown: [
    { endpoint: "/pubs", method: "GET", statusCode: 200, count: 50 },
  ],
  dailyRequestCounts: [
    { date: "2026-01-31", count: 30 },
    { date: "2026-02-01", count: 12 },
  ],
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
    expect(screen.getByText("42 requests (30d)")).toBeInTheDocument();
    expect(screen.getByText("Hitting limits")).toBeInTheDocument();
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
        ...SAMPLE_PAYLOAD,
        keys: [],
        endpointBreakdown: [],
        // The backend always sends one entry per day, even with no usage.
        dailyRequestCounts: [{ date: "2026-02-01", count: 0 }],
      })
    );

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText("No API keys.")).toBeInTheDocument();
    expect(screen.getAllByText("No requests yet.")).toHaveLength(2);
  });

  it("hides the engagement badge when the backend doesn't send a label", async () => {
    mockFetch(jsonResponse({ ...SAMPLE_PAYLOAD, engagementLabel: undefined }));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.queryByText("Hitting limits")).not.toBeInTheDocument();
  });

  it("shows an error message when the request fails", async () => {
    mockFetch(jsonResponse({ error: "nope" }, 500));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText(/Failed to load user/)).toBeInTheDocument();
  });

  it("shows an error message when the payload can't be normalized", async () => {
    mockFetch(jsonResponse({ profile: { id: "u1" } }));

    render(<AdminUserDetailView userId="u1" />);

    expect(await screen.findByText(/Failed to load user/)).toBeInTheDocument();
  });
});
