"use client";

/**
 * Microsoft Clarity (visitor counts, heatmaps, session replays), with no popup.
 * Because nobody is asked, Clarity runs with consent DENIED: it records visits but sets no cookies
 * and stores nothing on the visitor's device (which is what UK rules require without consent).
 * The footer tells visitors it is in use. Not loaded on a developer's own machine.
 */
import { useEffect } from "react";

const CLARITY_ID = "zmwv1oy3dn";

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] };
type W = Window & { clarity?: Clarity };

export function Analytics() {
  useEffect(() => {
    const w = window as W;
    if (w.clarity || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
    const queue: Clarity = (...args: unknown[]) => {
      (queue.q = queue.q || []).push(args);
    };
    w.clarity = queue;
    w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
    document.head.appendChild(s);
  }, []);
  return null;
}
