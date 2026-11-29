import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("@/lib/serverApiUrl", () => ({
  getServerApiUrl: () => "http://test-api",
  getTestingApiKeyHeader: () => ({}),
}));

import CityAmenityPubsPage, { generateMetadata } from "./page";

function mockFetchResponses({
  cities,
  amenityPubs,
  amenityTotal,
  cityPubs,
}: {
  cities?: string[];
  amenityPubs?: unknown[];
  amenityTotal?: number;
  cityPubs?: unknown[];
}) {
  global.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = input.toString();
    if (url.includes("/filters")) {
      return {
        ok: true,
        json: () => Promise.resolve({ data: { cities: cities ?? [] } }),
      } as unknown as Response;
    }
    if (url.includes("/pubs?")) {
      const isAmenityFiltered = url.includes("amenities%5B");
      const pubs = isAmenityFiltered ? amenityPubs ?? [] : cityPubs ?? amenityPubs ?? [];
      const total = isAmenityFiltered
        ? amenityTotal ?? pubs.length
        : (cityPubs ?? amenityPubs ?? []).length;
      return {
        ok: true,
        json: () => Promise.resolve({ data: pubs, pagination: { total } }),
      } as unknown as Response;
    }
    throw new Error(`unexpected fetch url: ${url}`);
  }) as unknown as typeof fetch;
}

const leedsDogFriendlyParams = Promise.resolve({
  city: "leeds",
  amenity: "dog-friendly",
});

const DOG_FRIENDLY_PUBS = [
  { id: "pub-1", name: "The Angel", city: "Leeds", isDogFriendly: true },
  { id: "pub-2", name: "The Oak", city: "Leeds", isDogFriendly: true },
  { id: "pub-3", name: "The Crown", city: "Leeds", isDogFriendly: true },
];

describe("CityAmenityPubsPage", () => {
  beforeEach(() => {
    notFoundMock.mockClear();
  });

  it("renders the heading, pub count and pub links for a known city and amenity", async () => {
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS,
      amenityTotal: DOG_FRIENDLY_PUBS.length,
      cityPubs: DOG_FRIENDLY_PUBS,
    });

    render(await CityAmenityPubsPage({ params: leedsDogFriendlyParams }));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Dog friendly pubs in Leeds"
    );
    expect(screen.getByText(/3 dog friendly pubs in Leeds/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /the angel/i })[0]
    ).toHaveAttribute("href", "/pubs/pub-1");
  });

  it("links the breadcrumb back to the city page", async () => {
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS,
      amenityTotal: DOG_FRIENDLY_PUBS.length,
      cityPubs: DOG_FRIENDLY_PUBS,
    });

    render(await CityAmenityPubsPage({ params: leedsDogFriendlyParams }));

    expect(screen.getByRole("link", { name: "Leeds" })).toHaveAttribute(
      "href",
      "/pubs/in/leeds"
    );
  });

  it("calls notFound() for an unknown amenity slug", async () => {
    mockFetchResponses({ cities: ["Leeds"] });

    await expect(
      CityAmenityPubsPage({
        params: Promise.resolve({ city: "leeds", amenity: "not-a-real-amenity" }),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("calls notFound() for a slug that matches no known city", async () => {
    mockFetchResponses({ cities: ["Leeds"] });

    await expect(
      CityAmenityPubsPage({
        params: Promise.resolve({ city: "nowhere", amenity: "dog-friendly" }),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("calls notFound() when fewer than 3 pubs match the amenity, to avoid thin pages", async () => {
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS.slice(0, 2),
      amenityTotal: 2,
      cityPubs: DOG_FRIENDLY_PUBS,
    });

    await expect(
      CityAmenityPubsPage({ params: leedsDogFriendlyParams })
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("shows the amenity filter in the API panel's request line", async () => {
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS,
      amenityTotal: DOG_FRIENDLY_PUBS.length,
      cityPubs: DOG_FRIENDLY_PUBS,
    });

    render(await CityAmenityPubsPage({ params: leedsDogFriendlyParams }));

    expect(
      screen.getByText("GET /pubs?city=Leeds&amenities%5BisDogFriendly%5D=true")
    ).toBeInTheDocument();
  });

  it("prompts to confirm the amenity on city pubs where it's still unknown", async () => {
    const cityPubs = [
      ...DOG_FRIENDLY_PUBS,
      { id: "pub-4", name: "The Unconfirmed Arms", city: "Leeds" },
    ];
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS,
      amenityTotal: DOG_FRIENDLY_PUBS.length,
      cityPubs,
    });

    render(await CityAmenityPubsPage({ params: leedsDogFriendlyParams }));

    expect(
      screen.getByRole("link", { name: /the unconfirmed arms/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Dog friendly unknown/)).toBeInTheDocument();
  });
});

describe("CityAmenityPubsPage generateMetadata", () => {
  it("builds the title and description from the resolved city, amenity and pub count", async () => {
    mockFetchResponses({
      cities: ["Leeds"],
      amenityPubs: DOG_FRIENDLY_PUBS,
      amenityTotal: DOG_FRIENDLY_PUBS.length,
      cityPubs: DOG_FRIENDLY_PUBS,
    });

    const metadata = await generateMetadata({ params: leedsDogFriendlyParams });

    expect(metadata.title).toBe("Dog friendly pubs in Leeds");
    expect(metadata.description).toContain("3 dog friendly pubs in Leeds");
  });

  it("falls back to 'Page not found' when the amenity slug is unknown", async () => {
    mockFetchResponses({ cities: ["Leeds"] });

    const metadata = await generateMetadata({
      params: Promise.resolve({ city: "leeds", amenity: "not-a-real-amenity" }),
    });

    expect(metadata.title).toBe("Page not found");
  });
});
