"use client";

/**
 * App-style page transitions (View Transitions API): opening a page slides it up over the old one,
 * going back slides it down to reveal the previous one. Link clicks and browser back/forward are
 * handled here; code that calls router.push wraps it in `withTransition`.
 * Browsers without the API, and reduced-motion users, just navigate normally.
 */
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

type Dir = "forward" | "back";
type VTDocument = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> } };

let done: (() => void) | null = null;
let currentPath = "";

export function withTransition(navigate: () => void, dir: Dir = "forward") {
  const doc = document as VTDocument;
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return navigate();
  done?.(); // finish any transition still waiting
  const root = document.documentElement;
  root.dataset.nav = dir;
  const t = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(() => done?.(), 2500); // never hold the screen on a slow page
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

export function PageTransitions() {
  const router = useRouter();
  const path = usePathname();

  // The new page has rendered: let the animation run (after Next has reset the scroll)
  useEffect(() => {
    currentPath = path;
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
      const to = url.pathname + url.search + url.hash;
      withTransition(() => router.push(to), url.pathname === "/" ? "back" : "forward");
    };
    // Browser / gesture back: hold the event, take the snapshot, then hand it on to Next
    const onPop = (e: PopStateEvent) => {
      if (!e.isTrusted || location.pathname === currentPath) return; // our own replay, or same page
      e.stopImmediatePropagation();
      const state = e.state;
      withTransition(() => window.dispatchEvent(new PopStateEvent("popstate", { state })), "back");
    };
    // capture phase so we run before React's handlers
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop, true);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop, true);
    };
  }, [router]);

  return null;
}
