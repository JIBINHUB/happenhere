import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverClient } from "./discover-client";

export const metadata: Metadata = {
  title: "Discover events near you across the UK",
  description: "What's on this week in London, Manchester, Plymouth, Bristol, Leeds, Birmingham and Edinburgh: gigs, comedy, cult cinema, festivals, family shows and food nights. Search, pick your seats, go.",
  alternates: { canonical: "/discover" },
};

export default function Page() {
  return (
    <Suspense>
      <DiscoverClient />
    </Suspense>
  );
}
