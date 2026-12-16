"use client";

/**
 * Site-wide smoothness:
 * - Glide scrolling on desktop (Lenis). Phones and tablets keep their own natural scrolling.
 * - Sections fade and rise into view as you scroll to them. Sections already on screen when a page
 *   opens are left alone, so nothing flashes. Dashboards and checkout stay instant.
 * Both are off for people who ask for reduced motion.
 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const TOOLS = /^\/(jibin|organise|dashboard|checkout|login|onboarding)|\/seats/;

let lenis: Lenis | null = null;

export function SmoothScroll() {
  const path = usePathname();

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (calm || touch) return;
    lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), autoRaf: true, anchors: true, allowNestedScroll: true, wheelMultiplier: 0.9 });
    return () => {
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  // a new page starts at the top straight away (no glide from the old position)
  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true, force: true });
  }, [path]);

  useEffect(() => {
    if (TOOLS.test(path) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = () => {
      document.querySelectorAll("main section, footer").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // only the outermost section animates, and only if it starts below the screen
        if (el.parentElement?.closest("section.bx-reveal")) return;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
        el.classList.add("bx-reveal");
        io.observe(el);
      });
    };
    const t = window.setTimeout(scan, 60);
    // pages that load their content a moment later
    const mo = new MutationObserver(() => scan());
    const main = document.getElementById("main");
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(t);
      mo.disconnect();
      io.disconnect();
    };
  }, [path]);

  return null;
}
