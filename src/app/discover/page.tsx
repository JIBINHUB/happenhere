import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverClient } from "./discover-client";

export const metadata: Metadata = { title: "Discover events", description: "Search concerts, festivals, comedy, cinema and community events across the UK." };

export default function Page() {
  return (
    <Suspense>
      <DiscoverClient />
    </Suspense>
  );
}
