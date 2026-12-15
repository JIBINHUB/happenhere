/**
 * Search and sharing information for Brittix (Google, Bing, WhatsApp, Facebook, X…).
 *
 * Every event, including new ones made in a dashboard, gets this automatically from its own details:
 * a title and description written for search, its UK address split into town, postcode, region and
 * country, Google's "Event" data (date, place, prices, line-up) and a share picture.
 */
import type { Metadata } from "next";
import { EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { toSlug as slugOf } from "@/lib/people";

export const SITE = "https://brittix.com";
export const BRAND = "Brittix";
export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE}${path.startsWith("/") ? "" : "/"}${path}`);

/* ---------- UK places ---------- */

type Nation = { code: "GB-ENG" | "GB-SCT" | "GB-WLS" | "GB-NIR"; name: string };
const ENG: Nation = { code: "GB-ENG", name: "England" };
const SCT: Nation = { code: "GB-SCT", name: "Scotland" };
const WLS: Nation = { code: "GB-WLS", name: "Wales" };
const NIR: Nation = { code: "GB-NIR", name: "Northern Ireland" };

/** Postcode areas (the letters at the start) outside England */
const AREA_NATION: Record<string, Nation> = {
  AB: SCT, DD: SCT, DG: SCT, EH: SCT, FK: SCT, G: SCT, HS: SCT, IV: SCT, KA: SCT, KW: SCT, KY: SCT, ML: SCT, PA: SCT, PH: SCT, TD: SCT, ZE: SCT,
  CF: WLS, LD: WLS, LL: WLS, NP: WLS, SA: WLS, SY: WLS,
  BT: NIR,
};
/** English regions by postcode area, for "Events in the South West" style wording */
const AREA_REGION: Record<string, string> = {
  PL: "South West England", TQ: "South West England", EX: "South West England", TR: "South West England", TA: "South West England", BS: "South West England", BA: "South West England", GL: "South West England", SN: "South West England", BH: "South West England", DT: "South West England", SP: "South West England",
  E: "London", EC: "London", N: "London", NW: "London", SE: "London", SW: "London", W: "London", WC: "London",
  M: "North West England", L: "North West England", WA: "North West England", WN: "North West England", BL: "North West England", OL: "North West England", SK: "North West England", PR: "North West England", BB: "North West England", FY: "North West England", LA: "North West England", CA: "North West England", CH: "North West England", CW: "North West England",
  LS: "Yorkshire", BD: "Yorkshire", HX: "Yorkshire", HD: "Yorkshire", WF: "Yorkshire", S: "Yorkshire", DN: "Yorkshire", HU: "Yorkshire", YO: "Yorkshire", HG: "Yorkshire",
  B: "West Midlands", CV: "West Midlands", WV: "West Midlands", WS: "West Midlands", DY: "West Midlands", ST: "West Midlands", TF: "West Midlands", WR: "West Midlands", HR: "West Midlands",
  NG: "East Midlands", DE: "East Midlands", LE: "East Midlands", NN: "East Midlands", LN: "East Midlands",
  NE: "North East England", SR: "North East England", DH: "North East England", DL: "North East England", TS: "North East England",
  CB: "East of England", NR: "East of England", IP: "East of England", CO: "East of England", CM: "East of England", SS: "East of England", LU: "East of England", AL: "East of England", SG: "East of England", PE: "East of England", MK: "South East England",
  BN: "South East England", RH: "South East England", GU: "South East England", RG: "South East England", OX: "South East England", SO: "South East England", PO: "South East England", ME: "South East England", CT: "South East England", TN: "South East England", KT: "South East England", SL: "South East England", HP: "South East England",
};

const POSTCODE = /\b([A-Z]{1,2})(\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i;

export type UkPlace = { street: string; town: string; postcode?: string; region: string; nation: Nation };

/** Splits "27 Peter St, Manchester M2 5QR" into street, town, postcode, region and nation */
export function ukPlace(e: Pick<EventItem, "address" | "city" | "venue">): UkPlace {
  const m = e.address.match(POSTCODE);
  const postcode = m ? `${m[1]}${m[2]} ${m[3]}`.toUpperCase() : undefined;
  const area = m?.[1].toUpperCase();
  const nation = (area && AREA_NATION[area]) || ENG;
  const region = nation === ENG ? (area && AREA_REGION[area]) || "England" : nation.name;
  // street = the address without the town and postcode at the end
  const street = e.address.replace(POSTCODE, "").replace(new RegExp(`,?\\s*${e.city}\\s*,?\\s*$`, "i"), "").replace(/[,\s]+$/, "").trim() || e.venue;
  return { street, town: e.city, postcode, region, nation };
}

/* ---------- Words for search results ---------- */

export const fullTitle = (e: EventItem) => `${e.title}${e.subtitle ? ` – ${e.subtitle}` : ""}`;
const fromPrice = (e: EventItem) => {
  const live = e.tiers.filter((t) => t.remaining > 0);
  return Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
};
const ukDate = (iso: string) => fmtDate(iso, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** e.g. "Magic Star Night – Family Entertainment Show tickets, Plymouth · Sun 10 Jan 2027" */
export function eventSeoTitle(e: EventItem) {
  return `${fullTitle(e)} tickets, ${e.city} · ${ukDate(e.startsAt)}`;
}

/** A short, inviting line for Google and share previews (about 155 characters) */
export function eventSeoDescription(e: EventItem) {
  const price = fromPrice(e);
  const when = `${ukDate(e.startsAt)}, ${fmtTime(e.startsAt)}`;
  const priceText = price === 0 ? "Free entry" : `Tickets from ${gbp(price)}`;
  const seats = e.seating === "reserved" ? "Pick your own seats" : "Instant e-tickets";
  const lead = `${fullTitle(e)} at ${e.venue}, ${e.city} · ${when}. ${priceText}. ${seats} on Brittix.`;
  // Who's on and who presents it come first, so people searching those names find the event
  const names = (e.lineup ?? []).map((a) => a.name);
  const starring = names.length ? `With ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]}.` : "";
  const extra = [starring, `Presented by ${e.host.name}.`, e.description.replace(/\s+/g, " ").trim()].filter(Boolean).join(" ");
  // Google shows about 155 characters; the rest still helps search engines match names
  const full = `${lead} ${extra}`;
  return full.length > 300 ? `${full.slice(0, 297).replace(/\s+\S*$/, "")}…` : full;
}

export function eventKeywords(e: EventItem) {
  const p = ukPlace(e);
  return [
    `${e.title} tickets`, `${e.title} ${e.city}`, `${e.category.toLowerCase()} in ${e.city}`, `events in ${e.city}`,
    `things to do in ${e.city}`, `${e.venue}`, `${e.city} events ${new Date(e.startsAt).getFullYear()}`,
    `events in ${p.region}`, e.host.name, `${e.host.name} events`, `${e.host.name} ${e.title}`,
    ...(e.lineup ?? []).flatMap((a) => [a.name, `${a.name} UK`, `${a.name} ${e.city}`, `${a.name} live`]), ...e.tags.map((t) => `${t.toLowerCase()} events ${e.city}`), "UK events", "Brittix",
  ];
}

/** Everything for the event page's <head> */
export function eventMetadata(e: EventItem): Metadata {
  const title = eventSeoTitle(e);
  const description = eventSeoDescription(e);
  const place = ukPlace(e);
  const image = abs(e.thumb && e.coverAspect ? e.thumb : e.cover);
  const url = `${SITE}/events/${e.slug}`;
  return {
    title: { absolute: `${title} | ${BRAND}` },
    description,
    keywords: eventKeywords(e),
    alternates: { canonical: url },
    openGraph: {
      type: "website", url, siteName: BRAND, locale: "en_GB",
      title: `${fullTitle(e)} · ${e.city}`,
      description,
      images: [{ url: image, alt: `${fullTitle(e)} at ${e.venue}, ${e.city}` }],
    },
    twitter: { card: "summary_large_image", title: `${fullTitle(e)} · ${e.city}`, description, images: [image] },
    other: {
      "geo.region": place.nation.code,
      "geo.placename": e.city,
      "event:start_time": londonIso(e.startsAt),
      "event:location": `${e.venue}, ${e.address}`,
    },
  };
}

/* ---------- Google's structured data ---------- */

/** A UTC time written as UK local time with its offset, e.g. 2027-07-10T19:00:00+01:00 in summer */
export function londonIso(iso: string) {
  const d = new Date(iso);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(d).map((p) => [p.type, p.value]));
  const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
  const offsetMin = Math.round((Date.parse(`${local}Z`) - d.getTime()) / 60000);
  const sign = offsetMin < 0 ? "-" : "+";
  const hh = String(Math.floor(Math.abs(offsetMin) / 60)).padStart(2, "0"), mm = String(Math.abs(offsetMin) % 60).padStart(2, "0");
  return `${local}${sign}${hh}:${mm}`;
}

/** Google "Event" data, so the event can show in Google's event listings with date, place and price */
export function eventJsonLd(e: EventItem) {
  const p = ukPlace(e);
  const url = `${SITE}/events/${e.slug}`;
  const soldOut = e.tiers.every((t) => t.remaining <= 0);
  const start = londonIso(e.startsAt);
  const doorTime = e.doors ? start.replace(/T\d\d:\d\d/, `T${e.doors}`) : undefined;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Event",
      "@id": `${url}#event`,
      name: fullTitle(e),
      description: e.description,
      url,
      image: [...new Set([e.cover, e.thumb, e.poster].filter(Boolean) as string[])].map(abs),
      startDate: start,
      ...(doorTime ? { doorTime } : {}),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      inLanguage: "en-GB",
      keywords: e.tags.join(", "),
      typicalAgeRange: /family|all ages/i.test(e.ageRule) ? "0-" : undefined,
      location: {
        "@type": "Place",
        name: e.venue,
        address: {
          "@type": "PostalAddress",
          streetAddress: p.street,
          addressLocality: p.town,
          addressRegion: p.region,
          ...(p.postcode ? { postalCode: p.postcode } : {}),
          addressCountry: "GB",
        },
      },
      organizer: { "@type": "Organization", name: e.host.name, url: `${SITE}/organisers/${slugOf(e.host.name)}` },
      ...(e.lineup?.length ? { performer: e.lineup.map((a) => ({ "@type": "Person", name: a.name, url: `${SITE}/performers/${slugOf(a.name)}`, ...(a.photo ? { image: abs(a.photo) } : {}) })) } : {}),
      isAccessibleForFree: e.tiers.every((t) => t.pricePence === 0),
      offers: e.tiers.map((t) => ({
        "@type": "Offer",
        name: t.name,
        url,
        price: (t.pricePence / 100).toFixed(2),
        priceCurrency: "GBP",
        availability: !e.onSale ? "https://schema.org/PreOrder" : soldOut || t.remaining <= 0 ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
        seller: { "@type": "Organization", name: BRAND, url: SITE },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Brittix", item: SITE },
        { "@type": "ListItem", position: 2, name: `Events in ${e.city}`, item: `${SITE}/discover?q=${encodeURIComponent(e.city)}` },
        { "@type": "ListItem", position: 3, name: fullTitle(e), item: url },
      ],
    },
  ];
}

/** Brittix itself, on every page: the brand, the website and its event search */
export const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE}/#org`,
    name: BRAND,
    url: SITE,
    logo: `${SITE}/icon.png`,
    description: "UK events and ticketing: discover gigs, comedy, cinema, festivals and community nights, host free private parties, and sell tickets with zero initial Brittix commission.",
    areaServed: { "@type": "Country", name: "United Kingdom" },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE}/#website`,
    name: BRAND,
    url: SITE,
    inLanguage: "en-GB",
    publisher: { "@id": `${SITE}/#org` },
    potentialAction: { "@type": "SearchAction", target: `${SITE}/discover?q={search_term_string}`, "query-input": "required name=search_term_string" },
  },
];
