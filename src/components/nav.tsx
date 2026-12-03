"use client";

import Link from "next/link";
import { useId } from "react";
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

const MENU: [string, string][] = [
  ["/", "Home"],
  ["/discover", "Discover"],
  ["/host", "Host a party"],
  ["/make-it-happen", "Make it happen"],
  ["/organise", "Sell tickets"],
  ["/tickets", "My tickets"],
];

const TITLES: [string, string][] = [
  ["/discover", "Discover"],
  ["/make-it-happen", "Make it happen"],
  ["/organise", "Sell tickets"],
  ["/tickets", "My tickets"],
  ["/host", "Host a party"],
];

// ---- Brittix mark (matches the brand artwork): B + slanted admit-one ticket + crowd + sparkles ----
export const B_PATH =
  "M12 5Q12 1.8 15.5 1.8H63C80 1.8 89 10.5 89 21.5C89 30 84.5 36.5 77 40.5C88 44.5 94 54 94 67C94 86 80 99.5 63 99.5H10Q5.5 99.5 6.5 96C14 80 40 72 68 66.8L40 60L10.5 46Z";
export const TICKET_PATH = "M3 47.5L72 27.7V41.7A5 5 0 0 0 72 51.7V65.7L3 85.5V71.5A5 5 0 0 0 3 61.5Z";
const spark = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;
const CROWD: [number, number][] = [[35, -0.5], [41.5, 2], [48, -1.5], [54.5, 1.5], [60.5, -0.5]];

/**
 * Brand mark: a bold B with an admit-one ticket sliced through it — notched both ends,
 * a perforation column and a cheering crowd — in violet → magenta → peach, with a sparkle.
 * Animation: the ticket slides in along its slant, the crowd bounces gently, the sparkle twinkles;
 * hovering the logo pushes the ticket forward.
 */
export function LogoMark({ size = 36, className, animate = true, mono = false, outline = false, gapColor }: { size?: number; className?: string; animate?: boolean; mono?: boolean; outline?: boolean; gapColor?: string }) {
  // On a coloured backdrop the logo keeps its colours and gets a clean white edge (the gaps turn white too)
  const gap = gapColor ?? (outline ? "#ffffff" : "var(--color-ink)");
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size * 1.04} height={size} viewBox="0 -2 108 104" aria-hidden className={clsx("overflow-visible", animate && "bx-animate", className)}>
      <defs>
        <linearGradient id={`bx-b${id}`} x1="8" y1="98" x2="92" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7b2ff7" />
          <stop offset="0.48" stopColor="#f012b4" />
          <stop offset="0.78" stopColor="#ff5fa2" />
          <stop offset="1" stopColor="#ffa95e" />
        </linearGradient>
        <linearGradient id={`bx-t${id}`} x1="3" y1="72" x2="72" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c81fe0" />
          <stop offset="0.5" stopColor="#ff2fa0" />
          <stop offset="1" stopColor="#ffb067" />
        </linearGradient>
        <clipPath id={`bx-tclip${id}`}>
          <path d={TICKET_PATH} />
        </clipPath>
        {/* white version: the gap around the ticket is cut out of the B so any background shows through */}
        <mask id={`bx-m${id}`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="160">
          <rect x="-20" y="-20" width="160" height="160" fill="#fff" />
          <path d={TICKET_PATH} fill="#000" stroke="#000" strokeWidth="8" strokeLinejoin="round" />
        </mask>
      </defs>
      {outline && <path d={B_PATH} fill="#ffffff" stroke="#ffffff" strokeWidth="9" strokeLinejoin="round" />}
      <path d={B_PATH} fill={mono ? "#ffffff" : `url(#bx-b${id})`} mask={mono ? `url(#bx-m${id})` : undefined} />
      <g className="bx-ticket">
        {/* dark gap that cuts the ticket out of the B */}
        {!mono && <path d={TICKET_PATH} fill={gap} stroke={gap} strokeWidth="8" strokeLinejoin="round" />}
        <path d={TICKET_PATH} fill={mono ? "#ffffff" : `url(#bx-t${id})`} stroke={mono ? "#ffffff" : `url(#bx-t${id})`} strokeWidth="3" strokeLinejoin="round" />
        {/* perforation */}
        {[52, 58.5, 65, 71.5].map((y) => (
          <circle key={y} cx="17.6" cy={y} r="1.8" fill={mono ? "rgb(122 32 190 / .75)" : gap} />
        ))}
        {/* crowd */}
        <g clipPath={`url(#bx-tclip${id})`}>
          <g className="bx-crowd" fill={mono ? "rgb(122 32 190 / .75)" : "#36105a"} stroke={mono ? "rgb(122 32 190 / .75)" : "#36105a"} strokeLinecap="round">
            {CROWD.map(([x, off]) => {
              const base = 86.5 - (x - 3) * 0.287;
              const h = 11 + off;
              return (
                <g key={x}>
                  <circle cx={x} cy={base - h} r="2.1" stroke="none" />
                  <path d={`M${x - 4} ${base}L${x - 2.6} ${base - h + 3.5}Q${x} ${base - h + 2} ${x + 2.6} ${base - h + 3.5}L${x + 4} ${base}Z`} stroke="none" />
                  <path d={`M${x - 2.2} ${base - h + 4.2}L${x - 4.6} ${base - h - 2.5}M${x + 2.2} ${base - h + 4.2}L${x + 4.6} ${base - h - 2.5}`} fill="none" strokeWidth="1.5" />
                </g>
              );
            })}
          </g>
        </g>
      </g>
      <path className="bx-spark" d={spark(100, 17, 7.5)} fill={mono || outline ? "#ffffff" : "#ffb36b"} />
    </svg>
  );
}

/** gapColor matches the backdrop where the logo sits: lighter violet in the header, deep violet in the footer. */
export function Logo({ className, gapColor = "#09090b" }: { className?: string; gapColor?: string }) {
  return (
    <Link href="/" className={clsx("group inline-flex shrink-0 items-center gap-2", className)} aria-label="Brittix home">
      <LogoMark gapColor={gapColor} />
      <span className="flex pt-[0.4em] text-[24px] font-bold leading-none tracking-[-0.04em]" aria-hidden>
        {["B", "r", "i", "t", "t", "ı", "x"].map((ch, i) => (
          <span key={i} className="relative">
            {ch}
            {ch === "ı" && <svg viewBox="0 0 12 12" className="bx-i-star absolute left-1/2 top-[-0.32em] h-[0.42em] w-[0.42em] -translate-x-1/2 overflow-visible"><path d="M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z" fill="#ffb36b" /></svg>}
          </span>
        ))}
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
          {title !== "Home" && <p className="hidden truncate text-[20px] font-medium tracking-[-0.03em] sm:block lg:hidden">{title}</p>}
        </div>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="soft-btn flex h-[52px] items-center gap-0.5 rounded-full px-1.5">
            {MENU.map(([href, label]) => {
              const on = href === "/" ? path === "/" : path.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={on ? "page" : undefined} className={clsx("block whitespace-nowrap rounded-full px-3.5 py-2.5 text-[14px] font-medium transition-colors", on ? "bg-white text-[#111]" : "text-white/75 hover:bg-white/10 hover:text-white")}>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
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
 * Floating bottom nav (phones and tablets), Iconly style: a soft raised white bar,
 * outline icon over label — black for the current page, grey for the rest.
 */
export function BottomNav() {
  const path = usePathname();
  if (isImmersive(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <nav aria-label="Main" className="bx-dock fixed inset-x-0 bottom-3 z-40 flex justify-center px-2.5 md:bottom-6 lg:hidden">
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
