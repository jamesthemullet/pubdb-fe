import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";
import { buildCityPageMetadata } from "@/lib/cityPageMetadata";
import { findCityBySlug } from "@/lib/citySlug";
import {
  fetchCities,
  fetchPubsForCity,
  CITY_PAGE_SIZE as PAGE_SIZE,
  pubLocation,
} from "@/lib/pubCityFetch";
import type { Pub } from "@/types/pub";
import ApiPanel from "./components/ApiPanel";
import HelpImprovePanel from "./components/HelpImprovePanel";
import styles from "./page.module.css";

async function resolveCity(slug: string): Promise<{
  city: string;
  pubs: Pub[];
  total: number;
} | null> {
  const cities = await fetchCities();
  const city = findCityBySlug(cities, slug);
  if (!city) return null;
  const { pubs, total } = await fetchPubsForCity(city);
  if (total === 0) return null;
  return { city, pubs, total };
}

type CityPageParams = { params: Promise<{ city: string }> };

export async function generateMetadata({
  params,
}: CityPageParams): Promise<Metadata> {
  const { city: slug } = await params;
  const resolved = await resolveCity(slug);
  if (!resolved) return { title: "City not found" };

  const { title, description } = buildCityPageMetadata(
    resolved.city,
    resolved.total
  );
  return {
    title,
    description,
    alternates: {
      canonical: `/pubs/in/${slug}`,
    },
    openGraph: { title: `${title} | Pub DB`, description },
    twitter: { card: "summary", title: `${title} | Pub DB`, description },
  };
}

export default async function CityPubsPage({
  params,
}: CityPageParams): Promise<ReactElement> {
  const { city: slug } = await params;
  const resolved = await resolveCity(slug);
  if (!resolved) notFound();

  const { city, pubs, total } = resolved;
  const pubWord = total === 1 ? "pub" : "pubs";

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/pubs" className={styles.breadcrumbLink}>
          Pubs
        </Link>
        <span className={styles.breadcrumbSep} aria-hidden="true">
          /
        </span>
        <span aria-current="page">{city}</span>
      </nav>

      <h1 className={styles.heading}>Pubs in {city}</h1>
      <p className={styles.intro}>
        {total} {pubWord} in {city} on Pub DB.
      </p>

      <div className={styles.grid}>
        {pubs.map((pub) => (
          <Link key={pub.id} href={`/pubs/${pub.id}`} className={styles.card}>
            <span className={styles.cardName}>{pub.name}</span>
            <span className={styles.cardLocation}>{pubLocation(pub)}</span>
          </Link>
        ))}
      </div>

      <HelpImprovePanel city={city} pubs={pubs} />
      <ApiPanel city={city} pubs={pubs} total={total} pageSize={PAGE_SIZE} />
    </div>
  );
}
