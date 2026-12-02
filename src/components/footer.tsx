import Link from "next/link";
import { Logo } from "./nav";
import { CookieSettings } from "./analytics";

export function Footer() {
  return (
    <footer className="mx-auto mt-24 max-w-[1240px] px-4 pb-32 md:px-8 md:pb-12">
      <div className="grid grid-cols-1 gap-10 border-t border-hair pt-10 md:grid-cols-[1.4fr_1fr_1fr_minmax(0,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-fg-3">
            Don&apos;t just discover events. Make them happen. Built in the UK for parties, promoters and communities.
          </p>
        </div>
        {[
          { h: "Platform", l: [["Discover events", "/discover"], ["Host a party", "/host"], ["Sell tickets", "/organise"], ["Make it happen", "/make-it-happen"]] },
          { h: "Account", l: [["My tickets", "/tickets"], ["Sign in", "/onboarding"]] },
          { h: "Legal", l: [["Terms", "#"], ["Privacy", "#"], ["Cookies", "#"], ["Accessibility", "#"]] },
        ].map((c) => (
          <div key={c.h}>
            <p className="label mb-4">{c.h}</p>
            <ul className="space-y-2.5 text-[14px] text-fg-2">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {t === "Cookies" ? <CookieSettings className="hover:text-fg" /> : <Link href={h} className="hover:text-fg">{t}</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-col justify-between gap-3 text-[12px] text-fg-3 md:flex-row">
        <p className="num">© 2026 Brittix · Prices in GBP · Times shown in UK time</p>
        <p>
          Created and designed by Leaf Creationism · Most photos are AI-generated and the people shown are not real · After Dark and Street Food Social photos by{" "}
          <a href="https://commons.wikimedia.org/wiki/User:PattayaPatrol" target="_blank" rel="noopener noreferrer" data-no-transition="true" className="underline decoration-white/25 underline-offset-2">PattayaPatrol</a>{" "}
          (CC BY-SA 4.0, Wikimedia Commons)
        </p>
      </div>
    </footer>
  );
}
