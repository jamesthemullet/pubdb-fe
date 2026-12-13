import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "@/hooks/useAuth";
import AdminGuard from "./AdminGuard";

describe("AdminGuard", () => {
  beforeEach(() => {
    replace.mockClear();
    vi.mocked(useAuth).mockReset();
  });

  it("renders nothing and does not redirect while auth is still loading", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isApproved: false,
      isAdmin: false,
      isLoading: true,
    });

    render(
      <AdminGuard>
        <div data-testid="child">admin content</div>
      </AdminGuard>
    );

    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects to / when the visitor is logged out", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isApproved: false,
      isAdmin: false,
      isLoading: false,
    });

    render(
      <AdminGuard>
        <div data-testid="child">admin content</div>
      </AdminGuard>
    );

    expect(replace).toHaveBeenCalledWith("/");
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("redirects to / when the signed-in user is not an admin", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { email: "alice@example.com", approved: true, admin: false },
      isApproved: true,
      isAdmin: false,
      isLoading: false,
    });

    render(
      <AdminGuard>
        <div data-testid="child">admin content</div>
      </AdminGuard>
    );

    expect(replace).toHaveBeenCalledWith("/");
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("renders children without redirecting when the signed-in user is an admin", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { email: "admin@example.com", approved: true, admin: true },
      isApproved: true,
      isAdmin: true,
      isLoading: false,
    });

    render(
      <AdminGuard>
        <div data-testid="child">admin content</div>
      </AdminGuard>
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
