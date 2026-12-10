import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCities } from "./fetchCities";

vi.mock("@/lib/serverApiUrl", () => ({
  getServerApiUrl: () => "http://test-api",
  getTestingApiKeyHeader: () => ({ "X-Testing-Api-Key": "test-key" }),
}));

function mockFetch(
  response: { ok: boolean; json?: () => Promise<unknown> } | null
) {
  global.fetch = vi.fn(async () => {
    if (response === null) throw new Error("network error");
    return response as unknown as Response;
  }) as unknown as typeof fetch;
}

describe("fetchCities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the cities from the filters response", async () => {
    mockFetch({
      ok: true,
      json: () => Promise.resolve({ data: { cities: ["Leeds", "Manchester"] } }),
    });

    expect(await fetchCities()).toEqual(["Leeds", "Manchester"]);
  });

  it("filters out non-string entries", async () => {
    mockFetch({
      ok: true,
      json: () => Promise.resolve({ data: { cities: ["Leeds", 42, null] } }),
    });

    expect(await fetchCities()).toEqual(["Leeds"]);
  });

  it("returns an empty array when the response has no cities", async () => {
    mockFetch({ ok: true, json: () => Promise.resolve({ data: {} }) });

    expect(await fetchCities()).toEqual([]);
  });

  it("returns an empty array when the response is not ok", async () => {
    mockFetch({ ok: false });

    expect(await fetchCities()).toEqual([]);
  });

  it("returns an empty array on a network error", async () => {
    mockFetch(null);

    expect(await fetchCities()).toEqual([]);
  });
});
