import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Pub } from "@/types/pub";

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

const fetchPub = vi.fn();

vi.mock("./fetchPub", () => ({
  fetchPub: (...args: unknown[]) => fetchPub(...args),
}));

import PubLayout, { generateMetadata } from "./layout";

const fullPub = {
  id: "pub-123",
  name: "The Harp",
  address: "1 High St",
  city: "London",
  postcode: "E1 1AA",
  country: "GB",
} as Pub;

describe("PubLayout", () => {
  beforeEach(() => {
    notFoundMock.mockClear();
    fetchPub.mockReset();
  });

  it("calls notFound() when the pub does not exist", async () => {
    fetchPub.mockResolvedValueOnce(null);

    await expect(
      PubLayout({
        children: <div>child</div>,
        params: Promise.resolve({ id: "does-not-exist" }),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalled();
  });

  it("renders children without JSON-LD when the pub is missing required fields", async () => {
    fetchPub.mockResolvedValueOnce({ id: "pub-123", name: "The Harp" } as Pub);

    const result = await PubLayout({
      children: <div data-testid="child">child</div>,
      params: Promise.resolve({ id: "pub-123" }),
    });
    render(result);

    expect(notFoundMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("renders children with JSON-LD when the pub has all required fields", async () => {
    fetchPub.mockResolvedValueOnce(fullPub);

    const result = await PubLayout({
      children: <div data-testid="child">child</div>,
      params: Promise.resolve({ id: "pub-123" }),
    });
    const { container } = render(result);

    expect(notFoundMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("child")).toBeInTheDocument();
    expect(container.querySelector('script[type="application/ld+json"]')).not.toBeNull();
  });
});

describe("generateMetadata (PubLayout)", () => {
  beforeEach(() => {
    fetchPub.mockReset();
  });

  it("falls back to generic metadata when the pub has no name", async () => {
    fetchPub.mockResolvedValueOnce(null);

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "does-not-exist" }),
    });

    expect(metadata.title).toBe("Pub Details");
  });

  it("builds pub-specific metadata when the pub is found", async () => {
    fetchPub.mockResolvedValueOnce(fullPub);

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "pub-123" }),
    });

    expect(metadata.title).toBe("The Harp — London");
  });
});
