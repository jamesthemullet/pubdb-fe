import { getServerApiUrl, getTestingApiKeyHeader } from "@/lib/serverApiUrl";
import type { Pub } from "@/types/pub";

export async function fetchPub(id: string): Promise<Pub | null> {
  try {
    const apiUrl = getServerApiUrl();
    const headers = getTestingApiKeyHeader();
    const res = await fetch(`${apiUrl}/api/v1/pubs/${id}`, {
      headers,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const raw: unknown = await res.json().catch(() => null);
    const pub =
      raw !== null && typeof raw === "object" && !Array.isArray(raw)
        ? "data" in raw
          ? (raw as { data: Pub }).data
          : (raw as Pub)
        : null;
    return pub?.name ? pub : null;
  } catch {
    return null;
  }
}
