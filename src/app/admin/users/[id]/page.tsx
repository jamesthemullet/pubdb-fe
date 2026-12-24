import type { Metadata } from "next";
import type { ReactElement } from "react";
import AdminUserDetailView from "../../components/AdminUserDetailView";

export const metadata: Metadata = {
  title: "Admin · User detail",
  description: "Pub DB user profile and API usage detail.",
  robots: { index: false },
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<ReactElement> {
  const { id } = await params;
  return <AdminUserDetailView userId={id} />;
}
