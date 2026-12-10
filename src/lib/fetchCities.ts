import { getServerApiUrl, getTestingApiKeyHeader } from "@/lib/serverApiUrl";

/** Cities with at least one pub, from the `/filters` endpoint. */
export async function fetchCities(): Promise<string[]> {
  try {
    const apiUrl = getServerApiUrl();
    const headers = getTestingApiKeyHeader();
    const res = await fetch(`${apiUrl}/api/v1/filters`, {
      headers,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const raw: unknown = await res.json().catch(() => null);
    const cities =
      raw && typeof raw === "object" && "data" in raw
        ? (raw as { data?: { cities?: unknown } }).data?.cities
        : undefined;
    return Array.isArray(cities)
      ? cities.filter((c): c is string => typeof c === "string")
      : [];
  } catch {
    return [];
  }
}
