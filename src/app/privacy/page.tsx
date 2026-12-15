import type { Metadata } from "next";
import { CookieSettings } from "@/components/analytics";

export const metadata: Metadata = { title: "Privacy & cookies", description: "What Brittix records and stores, the cookies we use, and how to change your choice.", alternates: { canonical: "/privacy" } };

const SECTIONS: { h: string; p: string; settings?: boolean }[] = [
  { h: "This is a preview", p: "Brittix is a design preview. Events, prices, bookings and votes shown here are demonstrations, and no payment is taken." },
  { h: "Visit measurement", p: "We use Microsoft Clarity to count visits and see how pages are used, including heatmaps and session replays. It runs without cookies and stores nothing on your device for this purpose. Microsoft processes that data under its own privacy statement." },
  { h: "Google Analytics", p: "We use Google Analytics to understand which pages and events people visit and how bookings go. Analytics cookies are only set if you choose Allow. If you don't, Google receives basic visit information without cookies. Google processes this data under its own privacy policy. We never use it for adverts." },
  { h: "Cookies", p: "Brittix does not set advertising cookies. Analytics cookies (Google Analytics) are only set with your permission.", settings: true },
  { h: "Saved on your device", p: "Your choices, such as your city, follows, saved events, votes and demo bookings, are kept in your browser's storage. Clearing your browser data removes them." },
  { h: "Maps and fonts", p: "Pages that show a map load it from Google Maps, and the typeface is loaded from Google Fonts. Google receives your request when these load." },
];

export default function Privacy() {
  return (
    <div className="mx-auto max-w-[720px] px-5 pt-10">
      <p className="label mb-3">Legal</p>
      <h1 className="font-display text-[33px] leading-[1.05] md:text-[47px]">Privacy &amp; cookies</h1>
      <div className="mt-10 space-y-4">
        {SECTIONS.map((s) => (
          <section key={s.h} className="card rounded-[22px] p-6">
            <h2 className="text-[18px] font-semibold">{s.h}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{s.p}</p>
            {s.settings && <CookieSettings />}
          </section>
        ))}
      </div>
    </div>
  );
}
