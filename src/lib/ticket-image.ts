/**
 * Draws a ticket as a PNG (same design as the pass on screen: Brittix mark, barcode, event photo,
 * details, QR code) so it can be saved to the phone or computer and opened without the internet.
 * Everything is drawn here on a canvas; only the event photo is loaded (same site, so it is allowed).
 */
import QRCode from "qrcode";
import { WORDMARK_LETTERS, WORDMARK_VIEWBOX } from "@/components/wordmark-paths";
import { barcodeBars } from "@/components/barcode";

export type TicketImage = {
  ref: string;
  index: number; // 0-based
  count: number;
  tier: string;
  title: string;
  place: string;
  date: string;
  time: string;
  seatLabel: string;
  seat: string;
  guest: string;
  doors: string;
  paid: string;
  photo: string;
};

const W = 1080;
const PAD = 54;
const FLAME = "#ff5a24";
const INK = "#0c0908";

function font(weight: number, px: number) {
  const fam = typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily : "system-ui";
  return `${weight} ${px}px ${fam}`;
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

function fit(c: CanvasRenderingContext2D, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

export async function drawTicket(t: TicketImage): Promise<Blob> {
  await document.fonts?.ready;
  const H = 1720;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const inner = W - PAD * 2;

  // the ticket paper, with the two side notches at the tear line
  const tearY = 1130;
  c.fillStyle = FLAME;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#fff";
  rounded(c, 30, 30, W - 60, H - 60, 60);
  c.fill();
  c.globalCompositeOperation = "destination-out";
  for (const x of [30, W - 30]) {
    c.beginPath();
    c.arc(x, tearY, 34, 0, Math.PI * 2);
    c.fill();
  }
  c.globalCompositeOperation = "source-over";
  c.fillStyle = FLAME;
  for (const x of [30, W - 30]) {
    c.beginPath();
    c.arc(x, tearY, 34, 0, Math.PI * 2);
    c.fill();
  }

  // Brittix mark + "Admit one"
  const [, , vbW, vbH] = WORDMARK_VIEWBOX.split(/\s+/).map(Number);
  const [vbX, vbY] = WORDMARK_VIEWBOX.split(/\s+/).map(Number);
  const markH = 46;
  const scale = markH / vbH;
  c.save();
  c.translate(PAD + 12, 78);
  c.scale(scale, scale);
  c.translate(-vbX, -vbY);
  c.fillStyle = INK;
  for (const l of WORDMARK_LETTERS) c.fill(new Path2D(l.d), "evenodd");
  c.restore();
  c.fillStyle = "rgba(0,0,0,.6)";
  c.font = font(700, 22);
  c.letterSpacing = "4px";
  c.fillText("ADMIT ONE", PAD + 12, 78 + markH + 34);
  c.letterSpacing = "0px";
  void vbW;

  // barcode
  const bc = barcodeBars(t.ref);
  const bcW = 380;
  const bcX = W - PAD - 12 - bcW;
  c.fillStyle = INK;
  for (const b of bc.bars) c.fillRect(bcX + (b.x / bc.width) * bcW, 74, (b.w / bc.width) * bcW, 100);

  // event photo panel
  const py = 210;
  const ph = 360;
  c.save();
  rounded(c, PAD, py, inner, ph, 52);
  c.clip();
  c.fillStyle = "#2a1a14";
  c.fillRect(PAD, py, inner, ph);
  const im = await loadImage(t.photo);
  if (im) {
    const s = Math.max(inner / im.width, ph / im.height);
    c.drawImage(im, PAD + (inner - im.width * s) / 2, py + (ph - im.height * s) / 2, im.width * s, im.height * s);
  }
  c.fillStyle = "rgba(0,0,0,.42)";
  c.fillRect(PAD, py, inner, ph);
  c.restore();
  // tier and count pills
  c.font = font(700, 25);
  c.letterSpacing = "1.5px";
  const tier = t.tier.toUpperCase();
  const tw = c.measureText(tier).width + 48;
  c.fillStyle = FLAME;
  rounded(c, PAD + 28, py + 28, tw, 58, 29);
  c.fill();
  c.fillStyle = "#fff";
  c.fillText(tier, PAD + 52, py + 66);
  const cnt = `${String(t.index + 1).padStart(2, "0")} / ${String(t.count).padStart(2, "0")}`;
  c.font = font(600, 26);
  const cw = c.measureText(cnt).width + 44;
  c.fillStyle = "rgba(0,0,0,.45)";
  rounded(c, W - PAD - 28 - cw, py + 28, cw, 58, 29);
  c.fill();
  c.fillStyle = "#fff";
  c.fillText(cnt, W - PAD - 28 - cw + 22, py + 66);
  c.letterSpacing = "0px";
  c.font = font(700, 50);
  c.fillText(fit(c, t.title, inner - 72), PAD + 36, py + ph - 40);

  // place + details grid
  c.fillStyle = "rgba(0,0,0,.5)";
  c.font = font(400, 31);
  c.fillText(fit(c, t.place, inner - 40), PAD + 24, py + ph + 70);
  const cells: [string, string][] = [
    ["Date", t.date], ["Starts", t.time], [t.seatLabel, t.seat],
    ["Guest", t.guest], ["Doors", t.doors], ["Paid", t.paid],
  ];
  const colW = (inner - 48) / 3;
  cells.forEach(([k, v], n) => {
    const col = n % 3;
    const row = Math.floor(n / 3);
    const y = py + ph + 150 + row * 128;
    const align: CanvasTextAlign = col === 0 ? "left" : col === 1 ? "center" : "right";
    const x = col === 0 ? PAD + 24 : col === 1 ? PAD + 24 + colW * 1.5 : W - PAD - 24;
    c.textAlign = align;
    c.fillStyle = "rgba(0,0,0,.45)";
    c.font = font(400, 27);
    c.fillText(k, x, y);
    c.fillStyle = INK;
    c.font = font(600, 36);
    c.fillText(fit(c, v, colW - 10), x, y + 50);
  });
  c.textAlign = "left";

  // tear line
  c.strokeStyle = "rgba(0,0,0,.14)";
  c.lineWidth = 5;
  c.setLineDash([16, 12]);
  c.beginPath();
  c.moveTo(PAD + 20, tearY);
  c.lineTo(W - PAD - 20, tearY);
  c.stroke();
  c.setLineDash([]);

  // QR code (same payload as on screen)
  const qr = QRCode.create(`hh:t:${t.ref}:${t.index + 1}`, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const qs = 400;
  const qx = PAD + 24;
  const qy = tearY + 70;
  const m = qs / (n + 2);
  c.fillStyle = INK;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (qr.modules.data[y * n + x]) {
        rounded(c, qx + (x + 1) * m + m * 0.04, qy + (y + 1) * m + m * 0.04, m * 0.92, m * 0.92, m * 0.18);
        c.fill();
      }
  const tx = qx + qs + 48;
  c.fillStyle = INK;
  c.font = font(700, 44);
  c.fillText("Scan at the door", tx, qy + 120);
  c.fillStyle = "rgba(0,0,0,.55)";
  c.font = font(400, 29);
  c.fillText("Show this picture at the entrance.", tx, qy + 178);
  c.fillText("Turn your brightness up.", tx, qy + 218);
  c.fillStyle = "rgba(0,0,0,.4)";
  c.font = font(600, 26);
  c.fillText(`Order #${t.ref}`, tx, qy + 300);
  c.fillText("brittix.com", tx, qy + 340);

  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("image"))), "image/png"));
}

/** Saves the picture: the phone's share sheet (Save Image) where there is one, otherwise a download. */
export async function saveTicketImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "image/png" });
  const touch = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Brittix ticket" });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
