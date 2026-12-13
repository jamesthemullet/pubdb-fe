import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/serverApiUrl", () => ({
  getServerApiUrl: () => "http://test-api",
  getTestingApiKeyHeader: () => ({}),
}));

import sitemap from "./sitemap";

const BASE = "https://www.thepubdb.com";

function mockFetchResponses({
  cities,
  pubPages,
}: {
  cities?: string[];
  pubPages?: Array<{ pubs: unknown[]; hasNext: boolean }>;
}) {
  let pageIndex = 0;
  global.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = input.toString();
    if (url.includes("/filters")) {
      return {
        ok: true,
        json: () => Promise.resolve({ data: { cities: cities ?? [] } }),
      } as unknown as Response;
    }
    if (url.includes("/pubs?")) {
      const page = pubPages?.[pageIndex] ?? { pubs: [], hasNext: false };
      pageIndex += 1;
      return {
        ok: true,
        json: () =>
          Promise.resolve({
            data: page.pubs,
            pagination: { hasNext: page.hasNext },
          }),
      } as unknown as Response;
    }
    throw new Error(`unexpected fetch url: ${url}`);
  }) as unknown as typeof fetch;
}

describe("sitemap", () => {
  beforeEach(() => {
    mockFetchResponses({});
  });

  it("includes the static public URLs in order", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.slice(0, 7)).toEqual([
      BASE,
      `${BASE}/pubs`,
      `${BASE}/docs`,
      `${BASE}/leaderboard`,
      `${BASE}/changelog`,
      `${BASE}/privacy`,
      `${BASE}/terms`,
    ]);
  });

  it("assigns correct priorities and change frequencies to static entries", async () => {
    const entries = await sitemap();
    const byUrl = Object.fromEntries(entries.map((e) => [e.url, e]));

    expect(byUrl[BASE].priority).toBe(1);
    expect(byUrl[BASE].changeFrequency).toBe("weekly");

    expect(byUrl[`${BASE}/pubs`].priority).toBe(0.9);
    expect(byUrl[`${BASE}/pubs`].changeFrequency).toBe("daily");

    expect(byUrl[`${BASE}/leaderboard`].priority).toBe(0.7);
    expect(byUrl[`${BASE}/leaderboard`].changeFrequency).toBe("daily");

    expect(byUrl[`${BASE}/privacy`].priority).toBe(0.3);
    expect(byUrl[`${BASE}/privacy`].changeFrequency).toBe("yearly");

    expect(byUrl[`${BASE}/terms`].priority).toBe(0.3);
    expect(byUrl[`${BASE}/terms`].changeFrequency).toBe("yearly");
  });

  it("adds a city page entry for every city from the city-list endpoint", async () => {
    mockFetchResponses({ cities: ["Leeds", "Newcastle upon Tyne"] });

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain(`${BASE}/pubs/in/leeds`);
    expect(urls).toContain(`${BASE}/pubs/in/newcastle-upon-tyne`);
  });

  it("adds a pub detail entry for every pub, paginating through the pubs endpoint", async () => {
    mockFetchResponses({
      pubPages: [
        { pubs: [{ id: "pub-1", updatedAt: "2026-01-01" }], hasNext: true },
        { pubs: [{ id: "pub-2" }], hasNext: false },
      ],
    });

    const entries = await sitemap();
    const byUrl = Object.fromEntries(entries.map((e) => [e.url, e]));

    expect(byUrl[`${BASE}/pubs/pub-1`].lastModified).toBe("2026-01-01");
    expect(byUrl[`${BASE}/pubs/pub-2`]).toBeDefined();
  });
});
