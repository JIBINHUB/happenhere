"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

/** QR renderer. Payload must be an opaque token (no personal data). */
export function DotQR({ value, size = 240, className, color = "#fff", shape = "dot" }: { value: string; size?: number; className?: string; color?: string; shape?: "dot" | "square" }) {
  const { n, cells } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    const data = qr.modules.data;
    const cells: [number, number][] = [];
    const inFinder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[y * n + x] && !inFinder(x, y)) cells.push([x, y]);
    return { n, cells };
  }, [value]);

  const finders: [number, number][] = [[0, 0], [n - 7, 0], [0, n - 7]];
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className={className} role="img" aria-label="Ticket QR code">
      {cells.map(([x, y]) =>
        shape === "dot" ? (
          <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.42} fill={color} />
        ) : (
          <rect key={`${x}-${y}`} x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.18} fill={color} />
        ),
      )}
      {finders.map(([x, y]) =>
        shape === "dot" ? (
          <g key={`${x}-${y}`}>
            <circle cx={x + 3.5} cy={y + 3.5} r={3} fill="none" stroke={color} strokeWidth={1} />
            <circle cx={x + 3.5} cy={y + 3.5} r={1.5} fill={color} />
          </g>
        ) : (
          <g key={`${x}-${y}`}>
            <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.6} fill="none" stroke={color} strokeWidth={1} />
            <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.8} fill={color} />
          </g>
        ),
      )}
    </svg>
  );
}
