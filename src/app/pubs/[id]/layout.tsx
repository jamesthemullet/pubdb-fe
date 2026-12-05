import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { buildPubJsonLd, type PubForJsonLd } from "@/lib/pubJsonLd";
import { fetchPub, fetchPubResult } from "./fetchPub";

const SITE_URL = "https://www.thepubdb.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const canonical = `/pubs/${id}`;
  const ogImage = [{ url: "/og-default.png", width: 1200, height: 630, alt: "Pub DB" }];
  const fallback: Metadata = {
    title: "Pub Details",
    description:
      "View detailed information about this pub — location, amenities, opening hours, beer selection, and more.",
    alternates: {
      canonical,
    },
    openGraph: {
      title: "Pub Details | Pub DB",
      description:
        "View detailed information about this pub — location, amenities, opening hours, beer selection, and more.",
      images: ogImage,
    },
    twitter: {
      card: "summary_large_image",
      title: "Pub Details | Pub DB",
      description:
        "View detailed information about this pub — location, amenities, opening hours, beer selection, and more.",
      images: ["/og-default.png"],
    },
  };

  try {
    const pub = await fetchPub(id);
    if (!pub?.name) return fallback;
    const title = pub.city ? `${pub.name} — ${pub.city}` : pub.name;
    const description = `View details, amenities, opening hours, and more for ${pub.name}${pub.city ? ` in ${pub.city}` : ""}.`;
    return {
      title,
      description,
      alternates: {
        canonical,
      },
      openGraph: {
        title: `${title} | Pub DB`,
        description,
        images: ogImage,
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} | Pub DB`,
        description,
        images: ["/og-default.png"],
      },
    };
  } catch {
    return fallback;
  }
}

export default async function PubLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { pub, notFound: pubNotFound } = await fetchPubResult(id);
  // Only 404 when the API confirms the pub doesn't exist. On network/server errors
  // fall through and let the client component fetch and handle the state.
  if (pubNotFound) notFound();

  const hasRequiredFields = pub?.name && pub.address && pub.city && pub.postcode && pub.country;

  if (!hasRequiredFields) return <>{children}</>;

  const jsonLd = buildPubJsonLd(pub as PubForJsonLd, `${SITE_URL}/pubs/${id}`);

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires inline script content; data is JSON-serialized, not raw HTML.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
