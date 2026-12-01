"use client";

/**
 * Soft ends for sideways rows: every `.edge-fade` element dissolves into the page on whichever
 * side still has content to scroll to. One listener for the whole app.
 */
import { useEffect } from "react";

function paint(el: HTMLElement) {
  const size = Math.round(Math.min(130, Math.max(36, el.clientWidth * 0.1)));
  const left = el.scrollLeft > 4;
  const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
  el.style.setProperty("--fade-l", left ? `${size}px` : "0px");
  el.style.setProperty("--fade-r", right ? `${size}px` : "0px");
}

export function EdgeFades() {
  useEffect(() => {
    let frame = 0;
    const all = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => document.querySelectorAll<HTMLElement>(".edge-fade").forEach(paint));
    };
    const onScroll = (e: Event) => {
      const el = e.target;
      if (el instanceof HTMLElement && el.classList.contains("edge-fade")) paint(el);
    };
    all();
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", all);
    window.addEventListener("load", all);
    // rows appear and change when pages or filters change
    const mo = new MutationObserver(all);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", all);
      window.removeEventListener("load", all);
    };
  }, []);
  return null;
}
