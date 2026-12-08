import Link from "next/link";
import clsx from "clsx";
import { img } from "@/lib/data";
import { IArrowRight } from "../icons";

type PillProps = {
  href?: string;
  onClick?: () => void;
  variant?: "white" | "flame" | "ghost" | "dark";
  /** Adds the round arrow knob on the right, like "Get tickets →" */
  arrow?: boolean;
  glow?: boolean;
  size?: "md" | "lg";
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
  type?: "button" | "submit";
  ariaLabel?: string;
};

export function Pill({ href, onClick, variant = "white", arrow, glow, size = "md", className, children, disabled, type = "button", ariaLabel }: PillProps) {
  const cls = clsx(
    "group inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[transform,background-color,opacity,box-shadow] duration-300 ease-[var(--ease-out-soft)] active:scale-[0.97] select-none",
    size === "lg" ? "h-14 text-[16px]" : "h-12 text-[15px]",
    arrow ? (size === "lg" ? "pl-7 pr-1.5" : "pl-6 pr-1.5") : size === "lg" ? "px-8" : "px-6",
    variant === "white" && "bg-white text-[#111] hover:bg-white/90",
    variant === "flame" && "bg-flame text-white hover:bg-flame-2",
    variant === "ghost" && "soft-btn text-fg hover:bg-tint-2",
    variant === "dark" && "bg-tint text-fg hover:bg-tint-2",
    glow && "",
    disabled && "pointer-events-none opacity-40",
    className,
  );
  const inner = (
    <>
      <span className={clsx("flex items-center gap-2", arrow && "flex-1 justify-center pr-2")}>{children}</span>
      {arrow && (
        <span
          className={clsx(
            "grid place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5",
            size === "lg" ? "h-11 w-11" : "h-9 w-9",
            variant === "white" ? "bg-[#111] text-white" : "bg-white text-black",
          )}
        >
          <IArrowRight size={18} />
        </span>
      )}
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls} aria-label={ariaLabel}>
        {inner}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} className={cls} disabled={disabled} aria-label={ariaLabel}>
      {inner}
    </button>
  );
}

/** Small value pill (prices, counts). */
export function MonoPill({ children, tone = "light", className }: { children: React.ReactNode; tone?: "light" | "dark" | "flame" | "track"; className?: string }) {
  return (
    <span
      className={clsx(
        "num inline-flex h-8 items-center rounded-[22px] px-3 text-[13px] font-medium",
        tone === "light" && "bg-tint-2 text-fg",
        tone === "dark" && "bg-tint text-fg",
        tone === "flame" && "bg-flame text-white",
        tone === "track" && "bg-track text-track-fg text-[11px] uppercase tracking-[0.1em]",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Chip({ children, active, onClick, className }: { children: React.ReactNode; active?: boolean; onClick?: () => void; className?: string }) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      {...(onClick ? { type: "button" as const, onClick, "aria-pressed": active } : {})}
      className={clsx(
        "inline-flex h-10 shrink-0 items-center rounded-[22px] border px-5 text-[14px] transition-colors duration-200",
        active ? "border-fg bg-fg font-semibold text-ink" : "border-hair bg-tint text-fg/80 hover:bg-tint-2",
        className,
      )}
    >
      {children}
    </Comp>
  );
}

export function Photo({ id, alt, w = 1200, h, className, priority }: { id: string; alt: string; w?: number; h?: number; className?: string; priority?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img(id, w, h)} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className={clsx("object-cover", className)} />;
}

// Letter avatars in Google-style colours (blue, red, yellow, green) instead of photos.
const GOING = [["A", "#4285F4"], ["S", "#EA4335"], ["R", "#FBBC05"], ["M", "#34A853"]] as const;

/** Overlapping avatar stack + "2.4k going" */
export function AvatarStack({ count, label = "going", size = 28 }: { count: number; label?: string; size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex -space-x-2.5">
        {GOING.map(([l, c]) => (
          <span
            key={l}
            aria-hidden
            style={{ width: size, height: size, background: c, fontSize: size * 0.44 }}
            className="grid place-items-center rounded-full border-2 border-ink font-semibold leading-none text-white"
          >
            {l}
          </span>
        ))}
      </div>
      <p className="text-[13px] text-fg-2">
        <span className="num font-semibold text-fg">{count >= 1000 ? `${(count / 1000).toFixed(1)}k` : count}+</span> {label}
      </p>
    </div>
  );
}

export function SectionHead({ title, action, eyebrow }: { title: React.ReactNode; action?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-[20px] font-bold tracking-[-0.03em] md:text-[26px]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 text-[13px] font-medium text-fg-2 transition-colors hover:text-fg">
      See all <IArrowRight size={15} />
    </Link>
  );
}

export function LiveDot({ className }: { className?: string }) {
  return <span className={clsx("live-dot inline-block h-1.5 w-1.5 rounded-full bg-flame", className)} aria-hidden />;
}

export function DemoBadge({ className }: { className?: string }) {
  return <span className={clsx("label rounded-[22px] border border-line px-2.5 py-1 text-[10px]", className)}>Demo data</span>;
}
