import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";
import { PUB_AMENITY_FIELDS, type PubAmenityField } from "@/constants/pubFormFields";
import { buildCityPageMetadata } from "@/lib/cityPageMetadata";
import { amenityKeyFromSlug, citySlug, findCityBySlug } from "@/lib/citySlug";
import {
  fetchCities,
  fetchPubsForCity,
  CITY_PAGE_SIZE as PAGE_SIZE,
  pubLocation,
} from "@/lib/pubCityFetch";
import type { Pub } from "@/types/pub";
import ApiPanel from "../components/ApiPanel";
import HelpImprovePanel from "../components/HelpImprovePanel";
import styles from "../page.module.css";

/** Below this many pubs the page is too thin to be worth indexing. */
const MIN_PUBS = 3;

type Resolved = {
  city: string;
  amenity: PubAmenityField;
  pubs: Pub[];
  total: number;
  allCityPubs: Pub[];
};

async function resolveCityAmenity(
  citySlugParam: string,
  amenitySlugParam: string
): Promise<Resolved | null> {
  const amenityKey = amenityKeyFromSlug(amenitySlugParam);
  if (!amenityKey) return null;
  const amenity = PUB_AMENITY_FIELDS.find((field) => field.key === amenityKey);
  if (!amenity) return null;

  const cities = await fetchCities();
  const city = findCityBySlug(cities, citySlugParam);
  if (!city) return null;

  const [{ pubs, total }, { pubs: allCityPubs }] = await Promise.all([
    fetchPubsForCity(city, amenityKey),
    fetchPubsForCity(city),
  ]);
  if (total < MIN_PUBS) return null;

  return { city, amenity, pubs, total, allCityPubs };
}

type AmenityPageParams = {
  params: Promise<{ city: string; amenity: string }>;
};

export async function generateMetadata({
  params,
}: AmenityPageParams): Promise<Metadata> {
  const { city: citySlugParam, amenity: amenitySlugParam } = await params;
  const resolved = await resolveCityAmenity(citySlugParam, amenitySlugParam);
  if (!resolved) return { title: "Page not found" };

  const { title, description } = buildCityPageMetadata(
    resolved.city,
    resolved.total,
    resolved.amenity.label
  );
  return {
    title,
    description,
    openGraph: { title: `${title} | Pub DB`, description },
    twitter: { card: "summary", title: `${title} | Pub DB`, description },
  };
}

export default async function CityAmenityPubsPage({
  params,
}: AmenityPageParams): Promise<ReactElement> {
  const { city: citySlugParam, amenity: amenitySlugParam } = await params;
  const resolved = await resolveCityAmenity(citySlugParam, amenitySlugParam);
  if (!resolved) notFound();

  const { city, amenity, pubs, total, allCityPubs } = resolved;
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
        <Link href={`/pubs/in/${citySlug(city)}`} className={styles.breadcrumbLink}>
          {city}
        </Link>
        <span className={styles.breadcrumbSep} aria-hidden="true">
          /
        </span>
        <span aria-current="page">{amenity.label}</span>
      </nav>

      <h1 className={styles.heading}>
        {amenity.label} pubs in {city}
      </h1>
      <p className={styles.intro}>
        {total} {amenity.label.toLowerCase()} {pubWord} in {city} on Pub DB.
      </p>

      <div className={styles.grid}>
        {pubs.map((pub) => (
          <Link key={pub.id} href={`/pubs/${pub.id}`} className={styles.card}>
            <span className={styles.cardName}>{pub.name}</span>
            <span className={styles.cardLocation}>{pubLocation(pub)}</span>
          </Link>
        ))}
      </div>

      <HelpImprovePanel city={city} pubs={allCityPubs} amenity={amenity} />
      <ApiPanel
        city={city}
        pubs={pubs}
        total={total}
        pageSize={PAGE_SIZE}
        amenity={amenity.key}
      />
    </div>
  );
}
