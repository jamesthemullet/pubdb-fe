import type { PubAmenityKey } from "@/constants/pubFormFields";
import { getServerApiUrl, getTestingApiKeyHeader } from "@/lib/serverApiUrl";
import type { Pub } from "@/types/pub";

export const CITY_PAGE_SIZE = 50;

export function pubLocation(pub: Pub): string {
  const area = pub.area || pub.borough || null;
  return area ? `${pub.city} · ${area}` : pub.city;
}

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

export async function fetchPubsForCity(
  city: string,
  amenity?: PubAmenityKey
): Promise<{ pubs: Pub[]; total: number }> {
  try {
    const apiUrl = getServerApiUrl();
    const headers = getTestingApiKeyHeader();
    const params = new URLSearchParams({ city, limit: String(CITY_PAGE_SIZE) });
    if (amenity) params.set(`amenities[${amenity}]`, "true");
    const res = await fetch(`${apiUrl}/api/v1/pubs?${params}`, {
      headers,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return { pubs: [], total: 0 };
    const raw: unknown = await res.json().catch(() => null);
    if (!raw || typeof raw !== "object") return { pubs: [], total: 0 };
    const data = "data" in raw ? (raw as { data: unknown }).data : null;
    const pagination =
      "pagination" in raw
        ? (raw as { pagination?: { total?: number } }).pagination
        : undefined;
    const pubs = Array.isArray(data) ? (data as Pub[]) : [];
    return { pubs, total: pagination?.total ?? pubs.length };
  } catch {
    return { pubs: [], total: 0 };
  }
}
