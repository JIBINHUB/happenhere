import { notFound } from "next/navigation";
import { findEvent } from "@/lib/events-server";
import { SeatPicker } from "./seat-picker";

// Read from the database on every visit, so dashboard edits show straight away
export const dynamic = "force-dynamic";

export const metadata = { title: "Choose seats", robots: { index: false } };

export default async function SeatsPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await findEvent((await params).slug);
  if (!e || e.seating !== "reserved") notFound();
  return <SeatPicker event={e} />;
}
