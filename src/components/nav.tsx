"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { motion } from "motion/react";
import { IBell, IChart, ICompass, IHome, IMegaphone, IParty, ISearch, ITicket } from "./icons";

const TABS = [
  { href: "/", label: "Home", icon: IHome },
  { href: "/discover", label: "Discover", icon: ICompass },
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
 * Brand mark: an orange gradient squircle with a white lowercase "h" whose stem pops a
 * little confetti burst — part monogram, part party popper.
 */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <defs>
        <linearGradient id="hh-mark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffa15c" />
          <stop offset=".55" stopColor="#ff6a1f" />
          <stop offset="1" stopColor="#e2520f" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#hh-mark)" />
      <rect x=".5" y=".5" width="31" height="31" rx="9.5" fill="none" stroke="#fff" strokeOpacity=".22" />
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
 * Floating bottom nav (phones AND desktop): black circles, the current page grows into a
 * black pill with its label, and an orange + for hosting a party.
 */
export function BottomNav() {
  const path = usePathname();
  if (isImmersive(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const onParty = path.startsWith("/host");

  const items = TABS.map((t) => ({ ...t, on: active(t.href) }));
  // Orange + sits right after the active tab (or after Home), like the reference
  const plusAt = Math.max(0, items.findIndex((t) => t.on)) + 1;

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-2 md:bottom-6">
      <ul className="flex items-center gap-1.5 rounded-full bg-white/55 p-1.5 shadow-[0_18px_50px_rgb(120_50_10/.18)] backdrop-blur-xl sm:gap-2">
        {items.map((t, i) => {
          const Icon = t.icon;
          return (
            <li key={t.href} className="contents">
              <span className="relative">
                <Link
                  href={t.href}
                  aria-current={t.on ? "page" : undefined}
                  aria-label={t.label}
                  className={clsx(
                    "relative flex h-[46px] items-center justify-center rounded-full text-white transition-[width,padding,background-color] duration-300 sm:h-[54px]",
                    t.on ? "w-[58px] gap-2 bg-flame shadow-[0_10px_24px_rgb(255_106_31/.45)] min-[410px]:w-auto min-[410px]:px-4 sm:px-5" : "w-[46px] bg-[#16110e] hover:bg-black sm:w-[54px]",
                  )}
                >
                  {t.on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-flame" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <Icon size={20} bold={t.on} className="relative" />
                  {t.on && <span className="relative hidden text-[14px] font-medium min-[410px]:inline">{t.label}</span>}
                </Link>
              </span>
              {i + 1 === plusAt && (
                <span className="relative">
                  <Link
                    href="/host"
                    aria-label="Host a party"
                    aria-current={onParty ? "page" : undefined}
                    className={clsx("group grid h-[46px] w-[46px] place-items-center rounded-full text-white transition-[transform,background-color] hover:scale-105 active:scale-95 sm:h-[54px] sm:w-[54px]", onParty ? "bg-flame shadow-[0_10px_24px_rgb(255_106_31/.45)]" : "bg-[#16110e] hover:bg-black")}
                  >
                    <IParty size={22} bold={onParty} className="transition-transform duration-300 group-hover:-rotate-12" />
                  </Link>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
