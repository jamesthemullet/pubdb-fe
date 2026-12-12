import Link from "next/link";
import { citySlug } from "@/lib/citySlug";
import styles from "./MorePubsInCity.module.css";

type Props = {
  city: string;
};

export default function MorePubsInCity({ city }: Props): React.JSX.Element | null {
  if (!city.trim()) return null;

  return (
    <section className={styles.section} aria-label="More pubs in this city">
      <Link href={`/pubs/in/${citySlug(city)}`} className={styles.link}>
        More pubs in {city} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
