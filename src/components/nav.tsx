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
 * Wordmark: red script "happen" with rounded capitals "HERE", no background.
 * Fonts (Pacifico, Nunito — both OFL, Google Fonts) are linked in the root layout.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={clsx("group inline-flex shrink-0", className)} aria-label="Happen Here home">
      <span className="inline-flex flex-col items-center pb-[4px] text-flame transition-transform duration-300 ease-[var(--ease-out-soft)] group-hover:-rotate-3 group-active:scale-95">
        <span className="font-logo text-[26px] leading-[1.35]" aria-hidden>
          happen
        </span>
        <span className="font-logo-caps mt-[3px] pl-[0.36em] text-[9.5px] font-extrabold leading-none tracking-[0.36em]" aria-hidden>
          HERE
        </span>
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
                  on ? "text-[#0a0a0a]" : "text-[#6b6b6b] hover:text-[#222]",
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
