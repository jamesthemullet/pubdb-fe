import Link from "next/link";
import { citySlug } from "@/lib/citySlug";
import styles from "./browse-by-city.module.css";

type Props = {
  cities: string[];
};

export default function BrowseByCity({ cities }: Props): React.JSX.Element | null {
  if (cities.length === 0) return null;

  const sorted = [...cities].sort((a, b) => a.localeCompare(b));

  return (
    <section className={styles.section} aria-label="Browse pubs by city">
      <h2 className={styles.heading}>Browse by city</h2>
      <ul className={styles.list}>
        {sorted.map((city) => (
          <li key={city}>
            <Link href={`/pubs/in/${citySlug(city)}`} className={styles.link}>
              {city}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
