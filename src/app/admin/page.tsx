import type { Metadata } from "next";
import AdminUsersView from "./components/AdminUsersView";

export const metadata: Metadata = {
  title: "Admin · Users",
  description: "Pub DB sign-ups and API usage.",
  robots: { index: false },
};

export default function AdminPage(){
  return <AdminUsersView />;
}
