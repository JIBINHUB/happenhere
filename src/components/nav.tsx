"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { motion } from "motion/react";
import { IBell, IChart, ICompass, IHome, IMegaphone, IParty, ISearch, ITicket } from "./icons";
import { AVATARS, img } from "@/lib/data";

const TABS = [
  { href: "/", label: "Home", icon: IHome },
  { href: "/discover", label: "Discover", icon: ICompass },
  { href: "/make-it-happen", label: "Happen", icon: IMegaphone },
  { href: "/organise", label: "Sell", icon: IChart },
  { href: "/tickets", label: "Tickets", icon: ITicket },
];

/**
 * Brand mark: a black squircle with a lowercase "h" monogram and a red dot —
 * the dot is the "here", the pin on the map where things happen.
 */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="10" fill="var(--color-fg)" />
      <path d="M11 8.5v15M11 16.5a5 5 0 0 1 10 0v7" fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="21.5" cy="9.5" r="2.6" fill="var(--color-flame, #e5352b)" />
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

export function Nav() {
  const path = usePathname();
  if (isImmersive(path)) return null;

  return (
    <header className="relative z-40">
      <div className="mx-auto grid h-[76px] max-w-[1240px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 md:px-8">
        <Link href="/onboarding" aria-label="Your profile" className="flex items-center gap-3 justify-self-start">
          <span className="block h-11 w-11 overflow-hidden rounded-full ring-2 ring-flame/70 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(AVATARS[5], 120, 120)} alt="" className="h-full w-full object-cover" />
          </span>
          <span className="hidden leading-tight md:block">
            <span className="block text-[12px] text-fg-3">Good evening</span>
            <span className="block text-[15px] font-bold tracking-[-0.02em]">Guest</span>
          </span>
        </Link>
        <Logo />
        <div className="flex items-center gap-2 justify-self-end">
          <Link href="/discover" aria-label="Search events" className="soft-btn hidden h-11 w-11 place-items-center rounded-full sm:grid">
            <ISearch size={20} />
          </Link>
          <Link href="/tickets" aria-label="Notifications, 2 new" className="soft-btn relative grid h-11 w-11 place-items-center rounded-full">
            <IBell size={20} />
            <span className="num absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-flame px-1 text-[10px] font-bold text-white">2</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Floating frosted tab bar + black create button — shown on phones AND desktop. Light icons idle, Bold when active. */
export function BottomNav() {
  const path = usePathname();
  if (isImmersive(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-4 z-40 flex items-center justify-center gap-2.5 px-3 md:bottom-6">
      <ul className="glass flex items-center gap-1 rounded-full p-1.5 shadow-[0_18px_50px_rgb(0_0_0/.5)]">
        {TABS.map((t) => {
          const on = active(t.href);
          const Icon = t.icon;
          return (
            <li key={t.href} className="relative">
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                aria-label={t.label}
                className={clsx(
                  "relative flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-300 md:flex-row md:gap-2",
                  on ? "w-[66px] text-white md:w-auto md:px-5" : "w-12 text-fg/55 hover:text-fg md:w-auto md:px-4",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-flame shadow-[0_8px_22px_rgb(229_53_43/.45)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon size={21} bold={on} className="relative" />
                <span className={clsx("relative font-semibold", on ? "text-[10.5px] md:text-[14px]" : "hidden text-[14px] lg:inline")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/host"
        aria-label="Host a party"
        aria-current={path.startsWith("/host") ? "page" : undefined}
        className={clsx(
          "group grid h-[62px] w-[62px] shrink-0 place-items-center rounded-full shadow-[0_14px_34px_rgb(0_0_0/.45)] transition-[transform,background-color] hover:scale-105 active:scale-95",
          path.startsWith("/host") ? "bg-flame text-white" : "bg-fg text-ink",
        )}
      >
        <IParty size={26} bold={path.startsWith("/host")} className="transition-transform duration-300 group-hover:-rotate-12" />
      </Link>
    </nav>
  );
}
