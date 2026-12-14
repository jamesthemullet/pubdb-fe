import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminUsersView from "./AdminUsersView";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const SAMPLE_PAYLOAD = {
  data: {
    totals: {
      totalUsers: 3,
      signUpsLast7Days: 1,
      activeLast7Days: 2,
      rateLimitedLast30Days: 1,
    },
    users: [
      {
        id: "u1",
        email: "alice@example.com",
        displayName: "Alice",
        signedUpAt: "2026-01-01T00:00:00.000Z",
        lastActiveAt: "2026-02-01T00:00:00.000Z",
        requestsLast30Days: 120,
        engagement: "active",
      },
      {
        id: "u2",
        email: "bob@example.com",
        displayName: "Bob",
        signedUpAt: "2026-01-10T00:00:00.000Z",
        lastActiveAt: null,
        requestsLast30Days: 0,
        engagement: "never-started",
      },
      {
        id: "u3",
        email: "carol@example.com",
        displayName: "Carol",
        signedUpAt: "2026-01-20T00:00:00.000Z",
        lastActiveAt: "2026-02-10T00:00:00.000Z",
        requestsLast30Days: 980,
        engagement: "hitting-limits",
      },
    ],
  },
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
        data: {
          totals: {
            totalUsers: 0,
            signUpsLast7Days: 0,
            activeLast7Days: 0,
            rateLimitedLast30Days: 0,
          },
          users: [],
        },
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

    fireEvent.click(screen.getByRole("button", { name: /Requests \(30d\)/ }));

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Bob");
    expect(rows[1]).toHaveTextContent("Alice");
    expect(rows[2]).toHaveTextContent("Carol");
  });

  it("shows an error message when the request fails", async () => {
    mockFetch(jsonResponse({ error: "nope" }, 500));

    render(<AdminUsersView />);

    expect(
      await screen.findByText(/Failed to load users/)
    ).toBeInTheDocument();
  });
});
