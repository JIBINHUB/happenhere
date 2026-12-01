"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { IBell, IChart, IHome, IMegaphone, IParty, ISearch, ITicket } from "./icons";

const NAV = [
  { href: "/", label: "Home", icon: IHome },
  { href: "/host", label: "Party", icon: IParty },
  { href: "/make-it-happen", label: "Happen", icon: IMegaphone },
  { href: "/organise", label: "Sell", icon: IChart },
  { href: "/tickets", label: "Tickets", icon: ITicket },
];

const TITLES: [string, string][] = [
  ["/discover", "Discover"],
  ["/make-it-happen", "Make it happen"],
  ["/organise", "Sell tickets"],
  ["/tickets", "My tickets"],
  ["/host", "Host a party"],
];

/**
 * Brand mark: a bold B with an admit-one ticket sliced through its waist
 * (violet → magenta → peach), plus a small sparkle. The ticket slides in on load
 * and nudges forward on hover; the sparkle twinkles.
 */
export function LogoMark({ size = 36, className, animate = true }: { size?: number; className?: string; animate?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={clsx("overflow-visible", animate && "bx-animate", className)}>
      <defs>
        <linearGradient id="bx-b" x1="10" y1="60" x2="52" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7b2ff7" />
          <stop offset="0.5" stopColor="#f107a3" />
          <stop offset="1" stopColor="#ffa45c" />
        </linearGradient>
        <linearGradient id="bx-t" x1="6" y1="40" x2="46" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d61dd0" />
          <stop offset="0.55" stopColor="#ff3d9a" />
          <stop offset="1" stopColor="#ffb36b" />
        </linearGradient>
        <mask id="bx-notch">
          <rect x="0" y="0" width="64" height="64" fill="#fff" />
          <circle cx="6" cy="33" r="3.4" fill="#000" />
          <circle cx="45" cy="33" r="3.4" fill="#000" />
        </mask>
      </defs>
      {/* B */}
      <path d="M14 5h20.5C42.6 5 48 10.2 48 17.4c0 4.6-2.4 8.2-6.3 10.2C47 29.6 51 34.3 51 41.2 51 51.3 43.8 59 33.4 59H14z" fill="url(#bx-b)" />
      {/* ticket, cut out of the B by a dark gap */}
      <g className="bx-ticket" transform="rotate(-13 28 33)">
        <rect x="4.5" y="23.5" width="42" height="19" rx="4" fill="var(--color-ink)" />
        <g mask="url(#bx-notch)">
          <rect x="6" y="25" width="39" height="16" rx="3" fill="url(#bx-t)" />
        </g>
        <path d="M14.5 27.5v11" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.1 3.6" />
        <path d="M20 37.5l3.2-4.2 2.6 2.6 3.4-5 4.8 6.6" fill="none" stroke="rgb(255 255 255 / .9)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* sparkle */}
      <path className="bx-spark" d="M56 2.5c.35 2.9 1.6 4.15 4.5 4.5-2.9.35-4.15 1.6-4.5 4.5-.35-2.9-1.6-4.15-4.5-4.5 2.9-.35 4.15-1.6 4.5-4.5z" fill="#ffa45c" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={clsx("group inline-flex shrink-0 items-center gap-2", className)} aria-label="Brittix home">
      <LogoMark />
      <span className="text-[23px] font-bold leading-none tracking-[-0.045em]" aria-hidden>
        Brittix
      </span>
    </Link>
  );
}

/** Pages that bring their own header/footer bar (photo heroes, checkout, seat map). */
function isImmersive(path: string) {
  return (
    path === "/onboarding" ||
    path === "/checkout" ||
    path.startsWith("/invite/") ||
    /^\/events\/[^/]+/.test(path) ||
    /^\/tickets\/[^/]+/.test(path)
  );
}

/** App-style header: round logo button + page title, bell pill with count, search circle. */
export function Nav() {
  const path = usePathname();
  if (isImmersive(path)) return null;
  const title = TITLES.find(([p]) => path.startsWith(p))?.[1] ?? "Home";

  return (
    <header className="relative z-40">
      <div className="mx-auto flex h-[84px] max-w-[1240px] items-center justify-between gap-3 px-5 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          {title !== "Home" && <p className="hidden truncate text-[20px] font-medium tracking-[-0.03em] sm:block">{title}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/tickets" aria-label="Notifications, 3 new" className="soft-btn flex h-[52px] items-center gap-2 rounded-full px-4">
            <IBell size={22} />
            <span className="num text-[17px] font-semibold">3</span>
          </Link>
          <Link href="/discover" aria-label="Search events" className="soft-btn grid h-[52px] w-[52px] place-items-center rounded-full">
            <ISearch size={22} />
          </Link>
        </div>
      </div>
    </header>
  );
}

/**
 * Floating bottom nav (phones AND desktop), Iconly style: a soft raised white bar,
 * outline icon over label — black for the current page, grey for the rest.
 */
export function BottomNav() {
  const path = usePathname();
  if (isImmersive(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-2.5 md:bottom-6">
      <ul className="nav-raised flex w-full max-w-[580px] items-stretch justify-between rounded-full px-2 py-2 sm:px-5">
        {NAV.map((t) => {
          const on = active(t.href);
          const Icon = t.icon;
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={clsx(
                  "flex flex-col items-center justify-center gap-1 rounded-full py-1.5 transition-colors duration-200 active:scale-95",
                  on ? "text-white" : "text-white/60 hover:text-white/85",
                )}
              >
                <span className={clsx("relative grid place-items-center", on && "drop-shadow-[0_0_10px_rgb(169_139_245/.9)]")}><Icon size={26} /></span>
                <span className={clsx("text-[10.5px] leading-none sm:text-[12px]", on ? "font-semibold" : "font-medium")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
