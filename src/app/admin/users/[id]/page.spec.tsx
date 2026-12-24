import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../components/AdminUserDetailView", () => ({
  default: ({ userId }: { userId: string }) => (
    <div data-testid="admin-user-detail-view">{userId}</div>
  ),
}));

import AdminUserDetailPage from "./page";

describe("AdminUserDetailPage (server)", () => {
  it("passes the route id through to AdminUserDetailView", async () => {
    render(await AdminUserDetailPage({ params: Promise.resolve({ id: "u1" }) }));

    expect(screen.getByTestId("admin-user-detail-view")).toHaveTextContent("u1");
  });
});
