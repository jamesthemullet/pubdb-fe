import { describe, expect, it, vi } from "vitest";
import {
  buildCityEntries,
  buildPubEntries,
  fetchAllCitiesForSitemap,
  fetchAllPubsForSitemap,
} from "./sitemapEntries";

const BASE = "https://example.test";

describe("buildCityEntries", () => {
  it("builds a /pubs/in/<slug> entry for each city", () => {
    const entries = buildCityEntries(["Leeds", "Newcastle upon Tyne"], BASE);
    expect(entries.map((e) => e.url)).toEqual([
      `${BASE}/pubs/in/leeds`,
      `${BASE}/pubs/in/newcastle-upon-tyne`,
    ]);
    expect(entries[0].changeFrequency).toBe("weekly");
    expect(entries[0].priority).toBe(0.6);
  });
});

describe("buildPubEntries", () => {
  it("builds a /pubs/<id> entry for each pub, carrying over updatedAt", () => {
    const entries = buildPubEntries(
      [
        { id: "pub-1", updatedAt: "2026-01-01" },
        { id: "pub-2" },
      ],
      BASE
    );
    expect(entries).toEqual([
      {
        url: `${BASE}/pubs/pub-1`,
        lastModified: "2026-01-01",
        changeFrequency: "weekly",
        priority: 0.5,
      },
      {
        url: `${BASE}/pubs/pub-2`,
        lastModified: undefined,
        changeFrequency: "weekly",
        priority: 0.5,
      },
    ]);
  });
});

describe("fetchAllCitiesForSitemap", () => {
  it("returns the cities from the filters endpoint", async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: () => Promise.resolve({ data: { cities: ["Leeds", "York"] } }),
    })) as unknown as typeof fetch;

    expect(await fetchAllCitiesForSitemap("http://api", {})).toEqual(["Leeds", "York"]);
  });

  it("returns an empty array when the request fails", async () => {
    global.fetch = vi.fn(async () => ({ ok: false, json: () => Promise.resolve(null) })) as unknown as typeof fetch;

    expect(await fetchAllCitiesForSitemap("http://api", {})).toEqual([]);
  });

  it("returns an empty array when fetch throws", async () => {
    global.fetch = vi.fn(async () => {
      throw new Error("network error");
    }) as unknown as typeof fetch;

    expect(await fetchAllCitiesForSitemap("http://api", {})).toEqual([]);
  });
});

describe("fetchAllPubsForSitemap", () => {
  it("paginates until pagination.hasNext is false", async () => {
    let call = 0;
    global.fetch = vi.fn(async () => {
      call += 1;
      if (call === 1) {
        return {
          ok: true,
          json: () =>
            Promise.resolve({
              data: [{ id: "pub-1" }, { id: "pub-2" }],
              pagination: { hasNext: true },
            }),
        };
      }
      return {
        ok: true,
        json: () =>
          Promise.resolve({
            data: [{ id: "pub-3", updatedAt: "2026-02-01" }],
            pagination: { hasNext: false },
          }),
      };
    }) as unknown as typeof fetch;

    const pubs = await fetchAllPubsForSitemap("http://api", {});
    expect(pubs).toEqual([
      { id: "pub-1", updatedAt: undefined },
      { id: "pub-2", updatedAt: undefined },
      { id: "pub-3", updatedAt: "2026-02-01" },
    ]);
    expect(call).toBe(2);
  });

  it("stops and returns what it has if a page request fails", async () => {
    let call = 0;
    global.fetch = vi.fn(async () => {
      call += 1;
      if (call === 1) {
        return {
          ok: true,
          json: () =>
            Promise.resolve({
              data: [{ id: "pub-1" }],
              pagination: { hasNext: true },
            }),
        };
      }
      return { ok: false, json: () => Promise.resolve(null) };
    }) as unknown as typeof fetch;

    expect(await fetchAllPubsForSitemap("http://api", {})).toEqual([
      { id: "pub-1", updatedAt: undefined },
    ]);
  });

  it("returns an empty array when fetch throws", async () => {
    global.fetch = vi.fn(async () => {
      throw new Error("network error");
    }) as unknown as typeof fetch;

    expect(await fetchAllPubsForSitemap("http://api", {})).toEqual([]);
  });
});
