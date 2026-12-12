import type { Metadata } from "next";
import { OrganiserApp } from "@/components/organiser-app";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

/** The organiser dashboard. Accounts are made by Brittix (or on /organise/dashboard). */
export default function Page() {
  return <OrganiserApp loginOnly />;
}
