/**
 * Veil over events that aren't on sale yet: the photo blurs and darkens, with the Brittix wordmark
 * and a quiet "Coming soon" in white on top.
 * Interactions underneath are blocked by the veil; callers also drop their links so keyboards skip them.
 */
import clsx from "clsx";
import type { EventItem } from "@/lib/data";
import { Wordmark } from "./nav";
import { FrostVeil } from "./frost-veil";

/** Only events marked on sale open; everything else shows as coming soon. */
export const isSoon = (e: EventItem) => !e.onSale;

/** "Coming" in small spaced capitals above a large thin "soon" ending in a pink full stop. */
function SoonMark({ sm }: { sm: boolean }) {
  return (
    <p className="leading-none">
      <span className={clsx("block font-medium uppercase text-white/55", sm ? "text-[6.5px] tracking-[0.35em]" : "text-[10px] tracking-[0.5em]")}>Coming</span>
      <span className={clsx("block font-light tracking-[-0.04em] text-white", sm ? "text-[20px]" : "mt-1 text-[46px]")}>
        soon<span className="text-[#ff5ac0]">.</span>
      </span>
    </p>
  );
}

export function ComingSoon({ size = "md", title, image, className }: { size?: "sm" | "md" | "lg"; title?: string; image?: string; className?: string }) {
  const sm = size === "sm";
  return (
    <div
      className={clsx(
        "absolute inset-0 z-20 grid place-items-center overflow-hidden rounded-[inherit] text-center text-white",
        className,
      )}
      role="note"
      aria-label="Coming soon"
    >
      {/* the blur layer reaches past the card so its edges and corners blur fully, then gets clipped */}
      <span aria-hidden className={clsx("absolute bg-[rgb(8_6_24/.55)]", sm ? "-inset-5 backdrop-blur-[14px]" : "-inset-10 backdrop-blur-[22px]")} />
      {/* frosted glass over the poster: frost creeps in from the edges and melts under a finger or the mouse */}
      {image && <FrostVeil image={image} small={sm} />}
      {image && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[rgb(8_6_24/.18)]" />}
      <div className="pointer-events-none relative flex flex-col items-center">
        <Wordmark className={clsx("w-auto text-white", sm ? "h-[11px]" : size === "lg" ? "h-[22px]" : "h-[18px]")} />
        <span className={clsx("block h-px bg-white/30", sm ? "my-1.5 w-5" : "my-3 w-8")} aria-hidden />
        {title && (
          <p
            className={clsx(
              "line-clamp-3 font-semibold leading-tight tracking-[-0.01em] text-white",
              sm ? "px-1.5 text-[10.5px]" : size === "lg" ? "max-w-[260px] px-4 text-[22px]" : "max-w-[220px] px-4 text-[17px]",
            )}
          >
            {title}
          </p>
        )}
      </div>
      {/* story bubbles are too small for it: just the logo and name there */}
      {!sm && (
        <div className={clsx("pointer-events-none absolute inset-x-0", size === "lg" ? "bottom-10" : "bottom-7")}>
          <SoonMark sm={sm} />
        </div>
      )}
    </div>
  );
}
