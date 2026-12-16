import type { Metadata } from "next";
import { Suspense } from "react";
import { OrganiserApp } from "@/components/organiser-app";

export const metadata: Metadata = { title: "Organiser dashboard", robots: { index: false, follow: false } };

/** The one organiser address: log in or create an account (?new=1), then the dashboard. */
export default function Page() {
  return <Suspense><OrganiserApp /></Suspense>;
}
