import { getServerApiUrl, getTestingApiKeyHeader } from "@/lib/serverApiUrl";
import type { Pub } from "@/types/pub";

export type FetchPubResult = {
  pub: Pub | null;
  /** True only when the API definitively reported the pub does not exist (HTTP 404). */
  notFound: boolean;
};

export async function fetchPubResult(id: string): Promise<FetchPubResult> {
  try {
    const apiUrl = getServerApiUrl();
    const headers = getTestingApiKeyHeader();
    const res = await fetch(`${apiUrl}/api/v1/pubs/${id}`, {
      headers,
      next: { revalidate: 3600 },
    });
    if (res.status === 404) return { pub: null, notFound: true };
    if (!res.ok) return { pub: null, notFound: false };
    const raw: unknown = await res.json().catch(() => null);
    const pub =
      raw !== null && typeof raw === "object" && !Array.isArray(raw)
        ? "data" in raw
          ? (raw as { data: Pub }).data
          : (raw as Pub)
        : null;
    return { pub: pub?.name ? pub : null, notFound: false };
  } catch {
    return { pub: null, notFound: false };
  }
}

export async function fetchPub(id: string): Promise<Pub | null> {
  return (await fetchPubResult(id)).pub;
}
