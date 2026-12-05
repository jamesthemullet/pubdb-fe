import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Home from "./page";

vi.mock("./features/pricing/pricing", () => ({
  default: () => <div data-testid="pricing">Pricing</div>,
}));

vi.mock("./features/homepage/hero-code-block", () => ({
  default: ({ initialJson }: { initialJson?: string | null }) => (
    <div data-testid="hero-code-block" data-has-data={initialJson != null} />
  ),
}));

vi.mock("@/lib/serverApiUrl", () => ({
  getServerApiUrl: () => "http://test-api",
  getTestingApiKeyHeader: () => ({}),
}));

global.fetch = vi.fn().mockResolvedValue({
  ok: false,
  json: () => Promise.resolve(null),
} as unknown as Response);

describe("Home page", () => {
  it("renders the hero heading", async () => {
    render(await Home());

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(/the pub database/i);
  });

  it("renders the hero CTA buttons", async () => {
    render(await Home());

    expect(screen.getByRole("link", { name: /get an api key/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse pubs/i })).toBeInTheDocument();
  });

  it("renders the early access banner", async () => {
    render(await Home());

    expect(screen.getByText(/early access/i)).toBeInTheDocument();
  });

  it("renders the contribute section", async () => {
    render(await Home());

    expect(screen.getByRole("link", { name: /find your local/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /add a missing pub/i })).toBeInTheDocument();
  });

  it("renders the pricing section", async () => {
    render(await Home());

    expect(screen.getByTestId("pricing")).toBeInTheDocument();
  });

  it("renders a browse-by-city link for each city the API returns", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async (input: RequestInfo | URL) => {
        if (input.toString().includes("/filters")) {
          return {
            ok: true,
            json: () => Promise.resolve({ data: { cities: ["Leeds", "Manchester"] } }),
          } as unknown as Response;
        }
        return { ok: false, json: () => Promise.resolve(null) } as unknown as Response;
      }
    );

    render(await Home());

    expect(screen.getByRole("link", { name: "Leeds" })).toHaveAttribute(
      "href",
      "/pubs/in/leeds"
    );
    expect(screen.getByRole("link", { name: "Manchester" })).toBeInTheDocument();
  });
});
