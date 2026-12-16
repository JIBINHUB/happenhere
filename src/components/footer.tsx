import Link from "next/link";
import { Logo } from "./nav";
import { STARS, filePage } from "@/lib/artists";

export function Footer() {
  return (
    <footer className="mx-auto mt-24 max-w-[1240px] px-4 pb-32 md:px-8 md:pb-12">
      <div className="grid grid-cols-1 gap-10 border-t border-hair pt-10 md:grid-cols-[1.4fr_1fr_1fr_minmax(0,1fr)]">
        <div>
          <Logo gapColor="#1f2277" />
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-fg-3">
            Don&apos;t just discover events. Make them happen. Built in the UK for parties, promoters and communities.
          </p>
        </div>
        {[
          { h: "Platform", l: [["Discover events", "/discover"], ["What's on near you", "/whats-on"], ["Host a party", "/host"], ["Sell tickets", "/organise"], ["Make it happen", "/make-it-happen"]] },
          { h: "Account", l: [["Profile and tickets", "/tickets"], ["Organiser login", "/dashboard"]] },
          { h: "Legal", l: [["Privacy & cookies", "/privacy"], ["Sitemap", "/sitemap"]] },
        ].map((c) => (
          <div key={c.h}>
            <p className="label mb-4">{c.h}</p>
            <ul className="space-y-2.5 text-[14px] text-fg-2">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {h.endsWith(".xml") ? <a href={h} data-no-transition="true" className="hover:text-fg">{t}</a> : <Link href={h} className="hover:text-fg">{t}</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 border-t border-hair pt-6 text-[12px] text-fg-3">
        <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
          <p className="num">© 2026 Brittix. All rights reserved. · Prices in GBP · Times in UK time</p>
          <p>
            Designed and built by <span className="font-semibold text-fg-2">Leaf Creationism</span>
          </p>
        </div>
        <details className="group mt-4">
          <summary className="w-fit cursor-pointer list-none text-fg-3 underline decoration-white/25 underline-offset-2 hover:text-fg-2 [&::-webkit-details-marker]:hidden">
            Image credits and notices
          </summary>
          <p className="mt-2 max-w-3xl text-[11px] leading-relaxed">
            Most photos are AI-generated and the people shown are not real. After Dark and Street Food Social photos by{" "}
            <a href="https://commons.wikimedia.org/wiki/User:PattayaPatrol" target="_blank" rel="noopener noreferrer" data-no-transition="true" className="underline decoration-white/25 underline-offset-2">PattayaPatrol</a> (CC BY-SA 4.0). Artist photos from Wikimedia Commons:{" "}
            {STARS.map((a, i) => (
              <span key={a.name}>
                {i > 0 && ", "}
                <a href={filePage(a.file!)} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="underline decoration-white/25 underline-offset-2">{a.name}</a> by {a.by} ({a.licence})
              </span>
            ))}
            . Visits measured with Microsoft Clarity and Google Analytics (analytics cookies only with your permission).
          </p>
        </details>
      </div>
    </footer>
  );
}
