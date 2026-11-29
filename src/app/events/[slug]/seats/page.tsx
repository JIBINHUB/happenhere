import { notFound } from "next/navigation";
import { EVENTS, getEvent } from "@/lib/data";
import { SeatPicker } from "./seat-picker";

export function generateStaticParams() {
  return EVENTS.filter((e) => e.seating === "reserved").map((e) => ({ slug: e.slug }));
}

export const metadata = { title: "Choose seats", robots: { index: false } };

export default async function SeatsPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = getEvent((await params).slug);
  if (!e || e.seating !== "reserved") notFound();
  return <SeatPicker event={e} />;
}
