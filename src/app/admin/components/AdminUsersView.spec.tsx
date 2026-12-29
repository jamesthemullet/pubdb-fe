import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminUsersView from "./AdminUsersView";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Mirrors the backend's AdminUsersPage (pub-api src/queries/adminUsers.ts).
function backendUser(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    id: "u1",
    username: "Alice",
    email: "alice@example.com",
    emailVerified: true,
    subscriptionTier: "HOBBY",
    subscriptionStatus: "INACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
    hasApiKey: true,
    totalRequests: 500,
    requestsLast7Days: 120,
    rateLimitedLast30Days: 0,
    lastUsed: "2026-02-01T00:00:00.000Z",
    engagementLabel: "active",
    ...overrides,
  };
}

const SAMPLE_PAYLOAD = {
  totals: {
    userCount: 3,
    signupsLast7Days: 1,
    activeUsersLast7Days: 2,
    rateLimitedUsersLast30Days: 1,
  },
  users: [
    backendUser({}),
    backendUser({
      id: "u2",
      username: "Bob",
      email: "bob@example.com",
      createdAt: "2026-01-10T00:00:00.000Z",
      requestsLast7Days: 0,
      lastUsed: null,
      engagementLabel: "never-started",
    }),
    backendUser({
      id: "u3",
      username: "Carol",
      email: "carol@example.com",
      createdAt: "2026-01-20T00:00:00.000Z",
      requestsLast7Days: 980,
      engagementLabel: "hitting-limits",
    }),
  ],
  nextCursor: null,
};

function mockFetch(response: Response): void {
  global.fetch = vi.fn().mockResolvedValue(response) as unknown as typeof fetch;
}

describe("AdminUsersView", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders summary tiles and the users table once data loads", async () => {
    mockFetch(jsonResponse(SAMPLE_PAYLOAD));

    render(<AdminUsersView />);

    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("Carol")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("shows an empty state when there are no users", async () => {
    mockFetch(
      jsonResponse({
        totals: {
          userCount: 0,
          signupsLast7Days: 0,
          activeUsersLast7Days: 0,
          rateLimitedUsersLast30Days: 0,
        },
        users: [],
        nextCursor: null,
      })
    );

    render(<AdminUsersView />);

    expect(await screen.findByText("No users yet.")).toBeInTheDocument();
  });

  it("filters rows by engagement badge", async () => {
    mockFetch(jsonResponse(SAMPLE_PAYLOAD));

    render(<AdminUsersView />);
    await screen.findByText("Alice");

    fireEvent.change(screen.getByLabelText("Engagement"), {
      target: { value: "hitting-limits" },
    });

    expect(screen.getByText("Carol")).toBeInTheDocument();
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();
    expect(screen.queryByText("Bob")).not.toBeInTheDocument();
  });

  it("sorts by requests when the column header is clicked", async () => {
    mockFetch(jsonResponse(SAMPLE_PAYLOAD));

    render(<AdminUsersView />);
    await screen.findByText("Alice");

    fireEvent.click(screen.getByRole("button", { name: /Requests \(7d\)/ }));

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Bob");
    expect(rows[1]).toHaveTextContent("Alice");
    expect(rows[2]).toHaveTextContent("Carol");
  });

  it("follows nextCursor so users beyond the first backend page are shown", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ ...SAMPLE_PAYLOAD, nextCursor: "MTAw" })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          ...SAMPLE_PAYLOAD,
          users: [backendUser({ id: "u4", username: "Dave" })],
        })
      );
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<AdminUsersView />);

    expect(await screen.findByText("Dave")).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(fetchMock.mock.calls).toEqual([
      ["/api/admin/users?limit=100"],
      ["/api/admin/users?limit=100&cursor=MTAw"],
    ]);
  });

  it("shows an error message when the request fails", async () => {
    mockFetch(jsonResponse({ error: "nope" }, 500));

    render(<AdminUsersView />);

    expect(
      await screen.findByText(/Failed to load users/)
    ).toBeInTheDocument();
  });
});
