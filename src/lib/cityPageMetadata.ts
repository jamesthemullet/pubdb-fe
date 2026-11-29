export type CityPageMetadata = {
  title: string;
  description: string;
};

/**
 * Builds the title/description for a `/pubs/in/[city]` landing page, or its
 * `/pubs/in/[city]/[amenity]` variant when `amenityLabel` is given (e.g.
 * "Dog friendly").
 */
export function buildCityPageMetadata(
  city: string,
  pubCount: number,
  amenityLabel?: string
): CityPageMetadata {
  const pubWord = pubCount === 1 ? "pub" : "pubs";
  const subject = amenityLabel ? `${amenityLabel.toLowerCase()} ${pubWord}` : pubWord;
  const title = amenityLabel ? `${amenityLabel} pubs in ${city}` : `Pubs in ${city}`;
  return {
    title,
    description: `Browse ${pubCount} ${subject} in ${city} on Pub DB — opening hours, amenities and more for each one.`,
  };
}
