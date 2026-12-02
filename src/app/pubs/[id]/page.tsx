import type { ReactElement } from "react";
import { fetchPub } from "./fetchPub";
import PubPageClient from "./PubPageClient";

export default async function PubPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<ReactElement> {
  const { id } = await params;
  const initialPub = await fetchPub(id);
  return <PubPageClient initialPub={initialPub} />;
}
