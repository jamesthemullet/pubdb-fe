import Link from "next/link";
import type { ReactElement } from "react";
import type { PubAmenityField } from "@/constants/pubFormFields";
import { pubCompletenessScore } from "@/lib/pubCompletenessScore";
import type { Pub } from "@/types/pub";
import styles from "./HelpImprovePanel.module.css";

type Props = {
  city: string;
  pubs: Pub[];
  /**
   * On an amenity page (`/pubs/in/[city]/[amenity]`), `pubs` should be every
   * pub in the city, not just the ones already confirmed for this amenity —
   * otherwise there's nothing left to ask visitors to confirm.
   */
  amenity?: PubAmenityField;
};

const MAX_PUBS = 5;

export default function HelpImprovePanel({
  city,
  pubs,
  amenity,
}: Props): ReactElement | null {
  if (amenity) {
    const unconfirmed = pubs
      .filter((pub) => pub[amenity.key] !== true && pub[amenity.key] !== false)
      .slice(0, MAX_PUBS);

    if (unconfirmed.length === 0) return null;

    return (
      <div className={styles.panel}>
        <h2 className={styles.heading}>Help improve {city}</h2>
        <p className={styles.intro}>
          It&apos;s not known whether these pubs have{" "}
          {amenity.label.toLowerCase()}. Know any of them well?
        </p>
        <ul className={styles.list}>
          {unconfirmed.map((pub) => (
            <li key={pub.id} className={styles.item}>
              <Link href={`/pubs/${pub.id}`} className={styles.pubLink}>
                {pub.name}
              </Link>
              <span className={styles.missing}>
                {amenity.label} unknown
              </span>
            </li>
          ))}
        </ul>
        <Link href="/add-pub" className={styles.addLink}>
          Know a pub we&apos;re missing? <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }

  const leastComplete = pubs
    .map((pub) => ({ pub, ...pubCompletenessScore(pub) }))
    .filter(({ score }) => score < 100)
    .sort((a, b) => a.score - b.score)
    .slice(0, MAX_PUBS);

  if (leastComplete.length === 0) return null;

  return (
    <div className={styles.panel}>
      <h2 className={styles.heading}>Help improve {city}</h2>
      <p className={styles.intro}>
        These listings are missing details. Know any of them well?
      </p>
      <ul className={styles.list}>
        {leastComplete.map(({ pub, missing }) => (
          <li key={pub.id} className={styles.item}>
            <Link href={`/pubs/${pub.id}`} className={styles.pubLink}>
              {pub.name}
            </Link>
            <span className={styles.missing}>
              Missing {missing.join(", ")}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/add-pub" className={styles.addLink}>
        Know a pub we&apos;re missing? <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
