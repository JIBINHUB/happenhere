"use client";

/**
 * Frosted glass over a "Coming soon" poster: frost creeps in from the edges, and melts where a
 * finger or the mouse touches it, then freezes over again.
 *
 * Browsers only allow a handful of live WebGL canvases at once (about 16 on desktop, fewer on
 * phones), and the site background already uses one. So frost only runs on cards near the
 * screen, a few at a time; any other card keeps the plain CSS blur underneath until a slot frees.
 */
import { useEffect, useRef } from "react";
import { createFrost, type FrostInstance, type FrostOptions } from "./frosted-window";

const MAX_LIVE = () => (window.matchMedia("(pointer: coarse)").matches ? 6 : 9);
let live = 0;
const waiting = new Set<() => void>();
const release = () => {
  live = Math.max(0, live - 1);
  const next = waiting.values().next().value;
  if (next) {
    waiting.delete(next);
    next();
  }
};

/** Dark violet ice so the white "Coming soon" text stays readable. */
const LOOK: FrostOptions = {
  frost: 0.24,
  strength: 1.05,
  contrast: 2.4,
  tintThin: [0.16, 0.14, 0.34],
  tintThick: [0.3, 0.27, 0.55],
  tintStrength: 0.42,
  brightness: 0.8,
  saturation: 0.9,
  haze: 0.95,
  // smooth, soft frost: almost no glitter, gentle refraction
  highlight: 0.03,
  highlightStrength: 0.25,
  refraction: 0.55,
  detail: 1.1,
  meltRadius: 0.3,
  refreeze: 2.5,
};

export function FrostVeil({ image, small }: { image: string; small?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const output = canvasRef.current;
    if (!host || !output || typeof WebGL2RenderingContext === "undefined") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let picture: HTMLImageElement | null = null;
    let instance: FrostInstance | null = null;
    let holding = false;
    let near = false;
    let first = true;
    let disposed = false;

    const scene = document.createElement("canvas");
    const ctx = scene.getContext("2d");
    const paint = (w: number, h: number) => {
      if (!picture || !ctx) return null;
      scene.width = w;
      scene.height = h;
      const r = Math.max(w / picture.naturalWidth, h / picture.naturalHeight);
      const dw = picture.naturalWidth * r, dh = picture.naturalHeight * r;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(picture, (w - dw) / 2, (h - dh) / 2, dw, dh);
      return scene;
    };

    const stop = () => {
      waiting.delete(begin);
      if (!instance && !holding) return;
      instance?.destroy();
      instance = null;
      host.classList.remove("is-ready");
      // free the GPU context straight away rather than waiting for garbage collection
      output.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      const fresh = output.cloneNode() as HTMLCanvasElement;
      output.replaceWith(fresh);
      (canvasRef as { current: HTMLCanvasElement | null }).current = fresh;
      holding = false;
      release();
    };

    function begin() {
      if (disposed || !near || !picture || instance || holding) return;
      if (live >= MAX_LIVE()) {
        waiting.add(begin);
        return;
      }
      live++;
      holding = true;
      const canvas = canvasRef.current!;
      instance = createFrost(
        { output: canvas, paint, onReady: () => host!.classList.add("is-ready") },
        { ...LOOK, textureScale: small ? 1.4 : 2.6, introDuration: reduce ? 0 : first ? 2.4 : 0.9, quality: small ? 0.5 : 0.8 },
      );
      first = false;
      if (!instance) {
        holding = false;
        release();
        return;
      }
      instance.refresh();
    }

    const loader = new Image();
    loader.crossOrigin = "anonymous";
    loader.decoding = "async";
    loader.onload = () => {
      if (disposed) return;
      picture = loader;
      begin();
    };
    loader.src = image;

    const io = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1]?.isIntersecting ?? false;
        if (near) begin();
        else stop();
      },
      { rootMargin: "80px" },
    );
    io.observe(host);

    return () => {
      disposed = true;
      loader.onload = null;
      io.disconnect();
      stop();
    };
  }, [image, small]);

  return (
    <div ref={hostRef} aria-hidden className="group absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full opacity-0 [transition:opacity_0.5s_ease] group-[.is-ready]:opacity-100" />
    </div>
  );
}
