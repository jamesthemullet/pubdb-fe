import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminGuard from "./components/AdminGuard";

export const metadata: Metadata = {
  title: "Admin",
  description: "Internal admin tools for Pub DB.",
  robots: { index: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
