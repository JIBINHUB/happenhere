"use client";

/**
 * App-style page transitions (View Transitions API): opening a page slides it up over the old one,
 * going back slides it down to reveal the previous one. Link clicks and browser back/forward are
 * handled here; code that calls router.push wraps it in `withTransition`.
 * Browsers without the API, and reduced-motion users, just navigate normally.
 *
 * Touch devices don't use the API: iPhone Safari only snapshots the area above its address bar, which
 * left a black strip under the menu bar and a box around it. There the real new page animates in.
 */
import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

type Dir = "forward" | "back";
type VTDocument = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> } };

let done: (() => void) | null = null;
let currentPath = "";
let entering: Dir | null = null; // touch devices: direction of the page about to appear

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/* A thin brand-coloured line across the top while the next page loads (only shows if it takes a moment) */
let bar: HTMLDivElement | null = null;
let barTimer = 0;
let barGuard = 0;
export function startProgress() {
  if (typeof document === "undefined") return;
  window.clearTimeout(barTimer);
  window.clearTimeout(barGuard);
  barGuard = window.setTimeout(endProgress, 8000); // never leave the line hanging
  barTimer = window.setTimeout(() => {
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "bx-progress";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    bar.dataset.state = "run";
  }, 120);
}
export function endProgress() {
  window.clearTimeout(barTimer);
  if (!bar || bar.dataset.state !== "run") return;
  bar.dataset.state = "done";
}

/* Start fetching a page as soon as a finger or mouse lands on its link, so it opens instantly */
const warmed = new Set<string>();
function warm(router: ReturnType<typeof useRouter>, href: string) {
  if (warmed.has(href)) return;
  warmed.add(href);
  window.setTimeout(() => warmed.delete(href), 30_000);
  try {
    (router.prefetch as (h: string, o?: { kind: string }) => void)(href, { kind: "full" });
  } catch {}
}
export function useWarm() {
  const router = useRouter();
  return (href: string) => warm(router, href);
}

export function withTransition(navigate: () => void, dir: Dir = "forward") {
  const doc = document as VTDocument;
  startProgress();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return navigate();
  if (isTouch()) {
    entering = dir;
    return navigate();
  }
  if (!doc.startViewTransition) return navigate();
  done?.(); // finish any transition still waiting
  const root = document.documentElement;
  root.dataset.nav = dir;
  const t = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(() => done?.(), 1200); // never hold the screen on a slow page: the loading screen takes over
        done = () => {
          clearTimeout(timer);
          done = null;
          resolve();
        };
        navigate();
      }),
  );
  t.finished.finally(() => {
    if (!done) delete root.dataset.nav;
  });
}

/** In-app trail of pages, so Back can return to wherever the visitor came from. */
const trail: string[] = [];
let replacing = false; // the next page swaps out the current one instead of stacking on it
export const canGoBack = () => trail.length > 1;

/**
 * Back arrow: return to the page you came from; if there isn't one in this visit (opened from a link,
 * or the browser history doesn't lead anywhere new), go to the sensible parent page instead.
 */
export function goBack(router: ReturnType<typeof useRouter>, parent: string) {
  const before = location.pathname;
  withTransition(() => {
    if (trail.length > 1 && trail[trail.length - 2] !== before) {
      router.back();
      // safety net: if the history step didn't change the page, go to the parent
      window.setTimeout(() => {
        if (location.pathname === before) {
          replacing = true;
          router.replace(parent);
        }
      }, 450);
    } else {
      replacing = true;
      router.replace(parent);
    }
  }, "back");
}

export function PageTransitions() {
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (trail[trail.length - 1] === path) { replacing = false; return; }
    if (replacing) {
      // swapped, not stacked: the page we left is no longer in the history behind us
      replacing = false;
      trail.pop();
      if (trail[trail.length - 1] !== path) trail.push(path);
      return;
    }
    if (trail[trail.length - 2] === path) trail.pop();
    else trail.push(path);
  }, [path]);

  // Touch devices: bring the new page in before it is first painted. `top` rather than a transform,
  // so fixed bars inside the page stay where they are.
  useLayoutEffect(() => {
    const dir = entering;
    entering = null;
    if (!dir) return;
    const main = document.getElementById("main");
    if (!main) return;
    main.style.position = "relative";
    const anim = main.animate(
      [{ opacity: 0, top: dir === "back" ? "-18px" : "32px" }, { opacity: 1, top: "0px" }],
      { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
    const clear = () => void (main.style.position = "");
    anim.onfinish = clear;
    return () => {
      anim.cancel();
      clear();
    };
  }, [path]);

  // The new page has rendered: let the animation run (after Next has reset the scroll)
  useEffect(() => {
    currentPath = path;
    endProgress();
    if (!done) return;
    const t = setTimeout(() => done?.(), 40);
    return () => clearTimeout(t);
  }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition === "true") return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault(); // Next's <Link> sees this and leaves the navigation to us
      startProgress();
      const to = url.pathname + url.search + url.hash;
      // Like an app: a link to the page you just came from steps back instead of stacking a copy,
      // so the phone's back button never lands on the page you left (seat picker, ticket, request...)
      if (trail.length > 1 && trail[trail.length - 2] === url.pathname && !url.search && !url.hash) {
        return withTransition(() => router.back(), "back");
      }
      // A back arrow on a page opened directly swaps this page out rather than adding to the history
      if (a.dataset.back === "true") {
        replacing = true;
        return withTransition(() => router.replace(to), "back");
      }
      withTransition(() => router.push(to), url.pathname === "/" ? "back" : "forward");
    };
    // Warm the page behind a link on hover (mouse) or the moment a finger touches it
    const internal = (t: EventTarget | null) => {
      const a = (t as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return null;
      const url = new URL(a.href);
      return url.origin === location.origin && url.pathname !== location.pathname ? url.pathname + url.search : null;
    };
    const onIntent = (e: Event) => {
      const href = internal(e.target);
      if (href) warm(router, href);
    };
    // capture phase so we run before React's handlers
    window.addEventListener("pointerover", onIntent, { capture: true, passive: true });
    window.addEventListener("touchstart", onIntent, { capture: true, passive: true });
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("pointerover", onIntent, true);
      window.removeEventListener("touchstart", onIntent, true);
    };
  }, [router]);

  return null;
}
