"use client";

/**
 * Google Maps preview for a party location. Uses the plain embed and search URLs, so it needs
 * no API key. Accepts a venue name, an address, "lat,lng" or a pasted Google Maps link.
 */
import { useEffect, useState } from "react";
import { IArrowUpRight, IPin } from "./icons";

const GOOGLE = /^(www\.|maps\.)?google\.(com|co\.uk)$|^maps\.app\.goo\.gl$|^goo\.gl$/;

function mapsLink(input: string) {
  if (!/^https?:\/\//i.test(input)) return null;
  try {
    const u = new URL(input);
    return GOOGLE.test(u.hostname) ? u : null;
  } catch {
    return null;
  }
}

/** What the embedded map should search for; empty when the input cannot be previewed. */
export function mapQuery(input: string) {
  const text = input.trim();
  if (!/^https?:\/\//i.test(text)) return text;
  const u = mapsLink(text);
  if (!u) return "";
  const pin = u.href.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? u.href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (pin) return `${pin[1]},${pin[2]}`;
  const q = u.searchParams.get("q") ?? u.searchParams.get("query");
  if (q) return q;
  const name = u.pathname.match(/\/place\/([^/]+)/)?.[1];
  try {
    return name ? decodeURIComponent(name.replace(/\+/g, " ")) : "";
  } catch {
    return "";
  }
}

export function mapOpenUrl(input: string) {
  const text = input.trim();
  return mapsLink(text)?.href ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}

export function PlaceMap({ place, className = "" }: { place: string; className?: string }) {
  const [shown, setShown] = useState(place);
  // wait for a pause in typing before reloading the map
  useEffect(() => {
    const t = setTimeout(() => setShown(place), 700);
    return () => clearTimeout(t);
  }, [place]);

  const q = mapQuery(shown);
  if (!shown.trim()) return null;

  return (
    <div className={`overflow-hidden rounded-[22px] border border-hair bg-tint ${className}`}>
      {q ? (
        <iframe
          title={`Map of ${q}`}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block h-[200px] w-full border-0"
        />
      ) : (
        <p className="px-5 py-6 text-center text-[13px] text-fg-3">This link can&apos;t be previewed here, but guests can still open it.</p>
      )}
      <a href={mapOpenUrl(shown)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-4 py-3.5 text-[14px] font-medium">
        <IPin size={18} />
        <span className="min-w-0 flex-1 truncate">{mapsLink(shown.trim()) ? q || "Pinned location" : shown}</span>
        <span className="flex shrink-0 items-center gap-1 text-fg-2">Open in Google Maps <IArrowUpRight size={15} /></span>
      </a>
    </div>
  );
}
