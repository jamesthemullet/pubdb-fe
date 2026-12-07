import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPub, fetchPubResult } from "./fetchPub";

vi.mock("@/lib/serverApiUrl", () => ({
  getServerApiUrl: () => "http://test-api",
  getTestingApiKeyHeader: () => ({ "X-Testing-Api-Key": "test-key" }),
}));

function mockFetch(
  response: { ok: boolean; status?: number; json?: () => Promise<unknown> } | null
) {
  global.fetch = vi.fn(async () => {
    if (response === null) throw new Error("network error");
    return response as unknown as Response;
  }) as unknown as typeof fetch;
}

describe("fetchPub", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the pub when the API responds with an unwrapped object", async () => {
    mockFetch({ ok: true, json: () => Promise.resolve({ id: "pub-1", name: "The Harp" }) });

    const pub = await fetchPub("pub-1");

    expect(pub).toEqual({ id: "pub-1", name: "The Harp" });
  });

  it("unwraps a { data } envelope", async () => {
    mockFetch({ ok: true, json: () => Promise.resolve({ data: { id: "pub-1", name: "The Harp" } }) });

    const pub = await fetchPub("pub-1");

    expect(pub).toEqual({ id: "pub-1", name: "The Harp" });
  });

  it("returns null when the response is not ok", async () => {
    mockFetch({ ok: false });

    expect(await fetchPub("missing")).toBeNull();
  });

  it("returns null when the payload has no name", async () => {
    mockFetch({ ok: true, json: () => Promise.resolve({ id: "pub-1" }) });

    expect(await fetchPub("pub-1")).toBeNull();
  });

  it("returns null on a network error", async () => {
    mockFetch(null);

    expect(await fetchPub("pub-1")).toBeNull();
  });
});

describe("fetchPubResult", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("flags notFound when the API responds 404", async () => {
    mockFetch({ ok: false, status: 404 });

    expect(await fetchPubResult("missing")).toEqual({ pub: null, notFound: true });
  });

  it("does not flag notFound on a server error", async () => {
    mockFetch({ ok: false, status: 500 });

    expect(await fetchPubResult("pub-1")).toEqual({ pub: null, notFound: false });
  });

  it("does not flag notFound on a network error", async () => {
    mockFetch(null);

    expect(await fetchPubResult("pub-1")).toEqual({ pub: null, notFound: false });
  });
});
