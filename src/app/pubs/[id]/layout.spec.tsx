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
const fetchPubResult = vi.fn();

vi.mock("./fetchPub", () => ({
  fetchPub: (...args: unknown[]) => fetchPub(...args),
  fetchPubResult: (...args: unknown[]) => fetchPubResult(...args),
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
    fetchPubResult.mockReset();
  });

  it("calls notFound() when the API reports the pub does not exist", async () => {
    fetchPubResult.mockResolvedValueOnce({ pub: null, notFound: true });

    await expect(
      PubLayout({
        children: <div>child</div>,
        params: Promise.resolve({ id: "does-not-exist" }),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalled();
  });

  it("renders children (no notFound) when the API request fails", async () => {
    fetchPubResult.mockResolvedValueOnce({ pub: null, notFound: false });

    const result = await PubLayout({
      children: <div data-testid="child">child</div>,
      params: Promise.resolve({ id: "pub-123" }),
    });
    const { container } = render(result);

    expect(notFoundMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("child")).toBeInTheDocument();
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
  });

  it("renders children without JSON-LD when the pub is missing required fields", async () => {
    fetchPubResult.mockResolvedValueOnce({
      pub: { id: "pub-123", name: "The Harp" } as Pub,
      notFound: false,
    });

    const result = await PubLayout({
      children: <div data-testid="child">child</div>,
      params: Promise.resolve({ id: "pub-123" }),
    });
    render(result);

    expect(notFoundMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("renders children with JSON-LD when the pub has all required fields", async () => {
    fetchPubResult.mockResolvedValueOnce({ pub: fullPub, notFound: false });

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
