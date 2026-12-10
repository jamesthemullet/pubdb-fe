import type { MetadataRoute } from "next";
import { getServerApiUrl, getTestingApiKeyHeader } from "@/lib/serverApiUrl";
import {
  buildCityEntries,
  buildPubEntries,
  fetchAllCitiesForSitemap,
  fetchAllPubsForSitemap,
  SITEMAP_MAX_URLS_PER_FILE,
} from "@/lib/sitemapEntries";

const BASE_URL = "https://www.thepubdb.com";

const STATIC_ENTRIES: MetadataRoute.Sitemap = [
  {
    url: BASE_URL,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 1,
  },
  {
    url: `${BASE_URL}/pubs`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.9,
  },
  {
    url: `${BASE_URL}/docs`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    url: `${BASE_URL}/leaderboard`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.7,
  },
  {
    url: `${BASE_URL}/changelog`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.6,
  },
  {
    url: `${BASE_URL}/privacy`,
    lastModified: new Date(),
    changeFrequency: "yearly",
    priority: 0.3,
  },
  {
    url: `${BASE_URL}/terms`,
    lastModified: new Date(),
    changeFrequency: "yearly",
    priority: 0.3,
  },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const apiUrl = getServerApiUrl();
  const headers = getTestingApiKeyHeader();
  const [cities, pubs] = await Promise.all([
    fetchAllCitiesForSitemap(apiUrl, headers),
    fetchAllPubsForSitemap(apiUrl, headers),
  ]);

  const entries = [
    ...STATIC_ENTRIES,
    ...buildCityEntries(cities, BASE_URL),
    ...buildPubEntries(pubs, BASE_URL),
  ];

  // Still well under Google's 50,000-URL-per-file limit today. If the pub count
  // ever grows past it, switch to `generateSitemaps` to split into an index
  // (and update robots.ts's sitemap URL accordingly) instead of truncating.
  return entries.slice(0, SITEMAP_MAX_URLS_PER_FILE);
}
