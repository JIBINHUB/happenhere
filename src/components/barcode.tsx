/** Decorative barcode strip (not scannable — the QR code is the real ticket). */
export function Barcode({ value, className, color = "currentColor" }: { value: string; className?: string; color?: string }) {
  let seed = 7;
  for (const ch of value) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  while (x < 120) {
    seed = (seed * 48271) % 2147483647;
    const w = 1 + (seed % 3);
    bars.push({ x, w });
    x += w + 1 + ((seed >> 4) % 2);
  }
  return (
    <svg viewBox={`0 0 ${x} 40`} preserveAspectRatio="none" className={className} aria-hidden>
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y="0" width={b.w} height="40" fill={color} />
      ))}
    </svg>
  );
}
