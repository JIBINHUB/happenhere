import type { Metadata } from "next";
import { OrganiserApp } from "@/components/organiser-app";

export const metadata: Metadata = { title: "Log in", robots: { index: false, follow: false } };

/** Log in page for organisers. Accounts are made by Brittix (or on /organise/dashboard). */
export default function Page() {
  return <OrganiserApp loginOnly />;
}
