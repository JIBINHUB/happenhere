import { notFound } from "next/navigation";
import { EVENTS } from "@/lib/data";
import { findEvent } from "@/lib/events-server";
import { SeatPicker } from "./seat-picker";

export function generateStaticParams() {
  return EVENTS.filter((e) => e.seating === "reserved").map((e) => ({ slug: e.slug }));
}

export const metadata = { title: "Choose seats", robots: { index: false } };

export default async function SeatsPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await findEvent((await params).slug);
  if (!e || e.seating !== "reserved") notFound();
  return <SeatPicker event={e} />;
}
