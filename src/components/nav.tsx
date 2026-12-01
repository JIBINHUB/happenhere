"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { IBell, IChart, IHome, IMegaphone, IParty, ISearch, ITicket } from "./icons";

const NAV = [
  { href: "/", label: "Home", icon: IHome },
  { href: "/discover", label: "Search", icon: ISearch },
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
 * Brand mark: a flat red tile with a white lowercase "h" whose stem pops a
 * little confetti burst — part monogram, part party popper.
 */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="11" fill="#e0353f" />
      <path d="M10.5 11v12.5M10.5 18a4.75 4.75 0 0 1 9.5 0v5.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g stroke="#fff" strokeWidth="2" strokeLinecap="round">
        <path d="M10.5 7.2V5.6" />
        <path d="M13.6 8.1l1.1-1.1" />
        <path d="M7.4 8.1L6.3 7" />
      </g>
      <circle cx="22.6" cy="9.4" r="1.7" fill="#fff" />
      <circle cx="18.2" cy="6.6" r="1" fill="#fff" fillOpacity=".8" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={clsx("flex items-center gap-2.5", className)} aria-label="Happen Here home">
      <LogoMark size={32} />
      <span className="font-display text-[19px] font-bold tracking-[-0.04em]">
        happen<span className="font-light text-fg-2">here</span>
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
          <Link href="/" aria-label="Happen Here home" className="soft-btn grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full">
            <LogoMark size={30} />
          </Link>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[22px] font-medium tracking-[-0.03em]">{title}</p>
            <p className="hidden text-[12px] text-fg-3 sm:block">happen here</p>
          </div>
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
                  on ? "text-[#0a0a0a]" : "text-[#a6a6a6] hover:text-[#555]",
                )}
              >
                <Icon size={26} />
                <span className={clsx("text-[10.5px] leading-none sm:text-[12px]", on ? "font-semibold" : "font-medium")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
