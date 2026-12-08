/**
 * Veil over events that aren't on sale yet: the photo blurs and darkens, with the Brittix wordmark
 * and a quiet "Coming soon" in white on top.
 * Interactions underneath are blocked by the veil; callers also drop their links so keyboards skip them.
 */
import clsx from "clsx";
import type { EventItem } from "@/lib/data";
import { Wordmark } from "./nav";

/** Only events marked on sale open; everything else shows as coming soon. */
export const isSoon = (e: EventItem) => !e.onSale;

export function ComingSoon({ size = "md", title, className }: { size?: "sm" | "md" | "lg"; title?: string; className?: string }) {
  const sm = size === "sm";
  return (
    <div
      className={clsx(
        "absolute inset-0 z-20 grid place-items-center bg-[rgb(8_6_24/.55)] text-center text-white backdrop-blur-[18px]",
        className,
      )}
      role="note"
      aria-label="Coming soon"
    >
      <div className="flex flex-col items-center">
        <Wordmark className={clsx("w-auto text-white", sm ? "h-[11px]" : size === "lg" ? "h-[22px]" : "h-[18px]")} />
        <span className={clsx("block h-px bg-white/30", sm ? "my-1.5 w-5" : "my-3 w-8")} aria-hidden />
        {title && (
          <p
            className={clsx(
              "line-clamp-3 font-semibold leading-tight tracking-[-0.01em] text-white",
              sm ? "mb-1 px-1.5 text-[10.5px]" : size === "lg" ? "mb-3 max-w-[260px] px-4 text-[22px]" : "mb-2.5 max-w-[220px] px-4 text-[17px]",
            )}
          >
            {title}
          </p>
        )}
        <p className={clsx("font-medium uppercase text-white/85", sm ? "text-[7.5px] tracking-[0.3em]" : "text-[10.5px] tracking-[0.45em]")}>
          Coming soon
        </p>
      </div>
    </div>
  );
}
