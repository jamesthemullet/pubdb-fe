import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Pub } from "@/types/pub";

const fetchPub = vi.fn();

vi.mock("./fetchPub", () => ({
  fetchPub: (...args: unknown[]) => fetchPub(...args),
}));

vi.mock("./PubPageClient", () => ({
  default: ({ initialPub }: { initialPub: Pub | null }) => (
    <div data-testid="pub-page-client">{initialPub ? initialPub.name : "none"}</div>
  ),
}));

import PubPage from "./page";

describe("PubPage (server)", () => {
  it("fetches the pub for the route param and passes it as initialPub", async () => {
    const pub = { id: "pub-123", name: "The Harp" } as Pub;
    fetchPub.mockResolvedValueOnce(pub);

    render(await PubPage({ params: Promise.resolve({ id: "pub-123" }) }));

    expect(fetchPub).toHaveBeenCalledWith("pub-123");
    expect(screen.getByTestId("pub-page-client")).toHaveTextContent("The Harp");
  });

  it("passes null through when the server fetch fails", async () => {
    fetchPub.mockResolvedValueOnce(null);

    render(await PubPage({ params: Promise.resolve({ id: "does-not-exist" }) }));

    expect(screen.getByTestId("pub-page-client")).toHaveTextContent("none");
  });
});
