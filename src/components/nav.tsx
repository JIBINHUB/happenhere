"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { WORDMARK_LETTERS, WORDMARK_VIEWBOX } from "./wordmark-paths";
import { IChart, IUser, IHome, IMegaphone, IParty, ISearch } from "./icons";
import { PartiesNear } from "./parties-near";
import { AVATAR_KEY, MEMBER_KEY } from "@/lib/member-api";

/** The logged-in member's picture, for the Profile tab (like Instagram's bottom bar). */
function useAvatar() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setUrl(localStorage.getItem(MEMBER_KEY) ? localStorage.getItem(AVATAR_KEY) : null);
    read();
    window.addEventListener("bx:avatar", read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener("bx:avatar", read); window.removeEventListener("storage", read); };
  }, []);
  return url;
}

const NAV = [
  { href: "/", label: "Home", icon: IHome },
  { href: "/host", label: "Party", icon: IParty },
  { href: "/make-it-happen", label: "Happen", icon: IMegaphone },
  { href: "/organise", label: "Sell", icon: IChart },
  { href: "/tickets", label: "Profile", icon: IUser },
];

const TITLES: [string, string][] = [
  ["/discover", "Discover"],
  ["/make-it-happen", "Make it happen"],
  ["/organise", "Sell tickets"],
  ["/tickets", "Profile"],
  ["/host", "Host a party"],
];

/** Brittix wordmark: white letters, the two t's cut like ticket stubs. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} fill="currentColor" aria-hidden>
      {WORDMARK_LETTERS.map((l) => (
        <path key={l.id} d={l.d} fillRule="evenodd" />
      ))}
    </svg>
  );
}

export function Logo({ className }: { className?: string; gapColor?: string }) {
  return (
    <Link href="/" className={clsx("inline-flex shrink-0 items-center text-white", className)} aria-label="Brittix home">
      <Wordmark className="h-[26px] w-auto md:h-[30px]" />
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
          <PartiesNear />
          <Link href="/discover" aria-label="Search events" className="soft-btn grid h-[52px] w-[52px] place-items-center rounded-full">
            <ISearch size={22} />
          </Link>
        </div>
      </div>
    </header>
  );
}

/**
 * Floating bottom nav (phones AND desktop) in iOS-style liquid glass: a clear, blurred capsule with
 * a lit rim, outline icon over label, and a glass lens that slides to the current page.
 */
export function BottomNav() {
  const path = usePathname();
  const avatar = useAvatar();
  if (isImmersive(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const at = NAV.findIndex((t) => active(t.href));

  return (
    <nav aria-label="Main" className="bx-dock fixed inset-x-0 bottom-3 z-40 flex justify-center px-2.5 md:bottom-6">
      <ul className="liquid-dock flex w-full max-w-[520px] items-stretch justify-between rounded-full p-1.5">
        <LiquidLens at={at} />
        {NAV.map((t) => {
          const on = active(t.href);
          const Icon = t.icon;
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={clsx(
                  "relative flex h-[58px] flex-col items-center justify-center gap-1 rounded-full transition-[color,scale] duration-200 active:scale-90",
                  on ? "text-white" : "text-white/70 hover:text-white",
                )}
              >
                <span className="relative grid place-items-center">
                  {t.href === "/tickets" && avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatar} alt="" className={clsx("h-[26px] w-[26px] rounded-full object-cover", on ? "ring-2 ring-white ring-offset-1 ring-offset-transparent" : "ring-1 ring-white/40")} />
                  ) : <Icon size={25} />}
                </span>
                <span className={clsx("relative text-[10.5px] leading-none sm:text-[12px]", on ? "font-semibold" : "font-medium")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The glass lens flows to the open tab like a drop of liquid: the edge in front leaps ahead, the
 * back edge follows, so it stretches across the gap, then pulls together and wobbles to rest.
 * Edges are counted in tabs (0 to 5) inside the dock's 6px padding.
 */
function LiquidLens({ at }: { at: number }) {
  const left = useMotionValue(Math.max(at, 0));
  const right = useMotionValue(Math.max(at, 0) + 1);
  const last = useRef(at);
  const n = NAV.length;

  useEffect(() => {
    const from = last.current;
    last.current = at;
    if (at < 0) return;
    if (from < 0) {
      left.jump(at);
      right.jump(at + 1);
      return;
    }
    const lead = { type: "spring", stiffness: 560, damping: 30, mass: 0.8 } as const;
    const tail = { type: "spring", stiffness: 210, damping: 19, mass: 0.9, delay: 0.03 } as const;
    const goingRight = at > from;
    const a = animate(left, at, goingRight ? tail : lead);
    const b = animate(right, at + 1, goingRight ? lead : tail);
    return () => {
      a.stop();
      b.stop();
    };
  }, [at, left, right]);

  const css = (v: number) => `calc(6px + (100% - 12px) * ${v / n})`;
  const x = useTransform(left, css);
  const width = useTransform([left, right], ([l, r]: number[]) => `calc((100% - 12px) * ${(r - l) / n})`);
  // a stretched drop is a little thinner
  const scaleY = useTransform([left, right], ([l, r]: number[]) => 1 - Math.min(0.12, Math.max(0, r - l - 1) * 0.07));

  return (
    <motion.span
      aria-hidden
      className="liquid-lens pointer-events-none absolute top-1.5 bottom-1.5 rounded-full"
      style={{ left: x, width, scaleY, opacity: at < 0 ? 0 : 1 }}
    />
  );
}
