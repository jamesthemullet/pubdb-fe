import type { MetadataRoute } from "next";
import { citySlug } from "@/lib/citySlug";

/** Google's hard per-sitemap-file limit. */
export const SITEMAP_MAX_URLS_PER_FILE = 50000;

export type SitemapPub = {
  id: string;
  updatedAt?: string;
};

export function buildCityEntries(cities: string[], baseUrl: string): MetadataRoute.Sitemap {
  return cities.map((city) => ({
    url: `${baseUrl}/pubs/in/${citySlug(city)}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
}

export function buildPubEntries(pubs: SitemapPub[], baseUrl: string): MetadataRoute.Sitemap {
  return pubs.map((pub) => ({
    url: `${baseUrl}/pubs/${pub.id}`,
    lastModified: pub.updatedAt,
    changeFrequency: "weekly",
    priority: 0.5,
  }));
}

export async function fetchAllCitiesForSitemap(
  apiUrl: string,
  headers: Record<string, string>
): Promise<string[]> {
  try {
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
    return Array.isArray(cities) ? cities.filter((c): c is string => typeof c === "string") : [];
  } catch {
    return [];
  }
}

const SITEMAP_PUB_PAGE_SIZE = 200;

export async function fetchAllPubsForSitemap(
  apiUrl: string,
  headers: Record<string, string>
): Promise<SitemapPub[]> {
  const pubs: SitemapPub[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(SITEMAP_PUB_PAGE_SIZE),
      });
      const res = await fetch(`${apiUrl}/api/v1/pubs?${params}`, {
        headers,
        next: { revalidate: 3600 },
      });
      if (!res.ok) break;
      const raw: unknown = await res.json().catch(() => null);
      if (!raw || typeof raw !== "object") break;

      const data = "data" in raw ? (raw as { data: unknown }).data : null;
      const pagination =
        "pagination" in raw
          ? (raw as { pagination?: { hasNext?: boolean } }).pagination
          : undefined;
      const pagePubs = Array.isArray(data) ? (data as Partial<SitemapPub>[]) : [];

      for (const pub of pagePubs) {
        if (typeof pub.id === "string") {
          pubs.push({ id: pub.id, updatedAt: pub.updatedAt });
        }
      }

      hasNext = Boolean(pagination?.hasNext) && pagePubs.length > 0;
      page += 1;
    } catch {
      break;
    }
  }

  return pubs;
}
