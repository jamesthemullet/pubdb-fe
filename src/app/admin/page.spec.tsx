import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AdminPage from "./page";

vi.mock("./components/AdminUsersView", () => ({
  default: () => <div data-testid="admin-users-view" />,
}));

describe("AdminPage", () => {
  it("renders the AdminUsersView component", () => {
    render(<AdminPage />);
    expect(screen.getByTestId("admin-users-view")).toBeInTheDocument();
  });
});
