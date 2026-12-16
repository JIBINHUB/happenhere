/**
 * Draws a ticket as a PNG (same design as the pass on screen: Brittix mark, barcode, event photo,
 * details, QR code) so it can be saved to the phone or computer and opened without the internet.
 * Everything is drawn here on a canvas; only the event photo is loaded (same site, so it is allowed).
 */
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

function wrap(c: CanvasRenderingContext2D, text: string, max: number, lines: number) {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (c.measureText(next).width <= max) line = next;
    else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  if (out.length > lines) { out.length = lines; out[lines - 1] = fit(c, out[lines - 1] + " …", max); }
  return out;
}

function drawMark(c: CanvasRenderingContext2D, x: number, y: number, h: number) {
  const [vbX, vbY, , vbH] = WORDMARK_VIEWBOX.split(/\s+/).map(Number);
  const s = h / vbH;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.translate(-vbX, -vbY);
  for (const l of WORDMARK_LETTERS) c.fill(new Path2D(l.d), "evenodd");
  c.restore();
}

export async function drawTicket(t: TicketImage): Promise<Blob> {
  await document.fonts?.ready;
  const inner = W - PAD * 2;
  const im = await loadImage(t.photo);

  // measure first: the picture is shown whole, so its height sets the layout
  const py = 210;
  const ph = im ? Math.min(Math.round((im.height / im.width) * inner), 1400) : 420;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = font(700, 54);
  const titleLines = wrap(probe, t.title, inner - 72, 2);
  const placeY = py + ph + 80;
  const gridY = placeY + 92;
  const tearY = gridY + 128 + 110;
  const qs = 400;
  const qy = tearY + 70;
  const H = qy + qs + 100;

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;

  // the ticket paper, with the two side notches at the tear line
  c.fillStyle = FLAME;
  c.fillRect(0, 0, W, H);
  c.save();
  rounded(c, 30, 30, W - 60, H - 60, 60);
  c.clip();
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  // Brittix watermark, faint and tilted
  c.save();
  c.globalAlpha = 0.055;
  c.fillStyle = INK;
  c.translate(W / 2, H / 2);
  c.rotate((-24 * Math.PI) / 180);
  for (let row = -9; row <= 9; row++)
    for (let col = -4; col <= 4; col++) drawMark(c, col * 250 + (row % 2 ? 0 : 125) - 100, row * 115, 46);
  c.restore();
  c.restore();
  c.fillStyle = FLAME;
  for (const x of [30, W - 30]) {
    c.beginPath();
    c.arc(x, tearY, 34, 0, Math.PI * 2);
    c.fill();
  }

  // Brittix mark + "Admit one"
  c.fillStyle = INK;
  drawMark(c, PAD + 12, 78, 46);
  c.fillStyle = "rgba(0,0,0,.6)";
  c.font = font(700, 22);
  c.letterSpacing = "4px";
  c.fillText("ADMIT ONE", PAD + 12, 78 + 46 + 34);
  c.letterSpacing = "0px";

  // barcode
  const bc = barcodeBars(t.ref);
  const bcW = 380;
  const bcX = W - PAD - 12 - bcW;
  c.fillStyle = INK;
  for (const b of bc.bars) c.fillRect(bcX + (b.x / bc.width) * bcW, 74, (b.w / bc.width) * bcW, 100);

  // event picture, whole, over a blurred copy of itself
  c.save();
  rounded(c, PAD, py, inner, ph, 44);
  c.clip();
  c.fillStyle = "#1d1410";
  c.fillRect(PAD, py, inner, ph);
  if (im) {
    const s = Math.max(inner / im.width, ph / im.height);
    c.drawImage(im, PAD + (inner - im.width * s) / 2, py + (ph - im.height * s) / 2, im.width * s, im.height * s);
  }
  // darken the bottom so the name reads on any picture
  const g = c.createLinearGradient(0, py + ph * 0.33, 0, py + ph);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.5, "rgba(0,0,0,.35)");
  g.addColorStop(1, "rgba(0,0,0,.8)");
  c.fillStyle = g;
  c.fillRect(PAD, py, inner, ph);
  c.restore();
  // tier and count pills
  c.font = font(700, 23);
  c.letterSpacing = "4px";
  const tier = t.tier.toUpperCase();
  const tw = c.measureText(tier).width + 90;
  c.fillStyle = "rgba(0,0,0,.4)";
  rounded(c, PAD + 24, py + 24, tw, 58, 29);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.3)";
  c.lineWidth = 2;
  c.stroke();
  // flame jewel with a star
  const jx = PAD + 24 + 29, jy = py + 24 + 29;
  const jg = c.createLinearGradient(jx - 18, jy - 18, jx + 18, jy + 18);
  jg.addColorStop(0, "#ffb08f"); jg.addColorStop(0.5, FLAME); jg.addColorStop(1, "#c2380c");
  c.fillStyle = jg;
  c.beginPath(); c.arc(jx, jy, 18, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const rr = k % 2 ? 4.5 : 10; c.lineTo(jx + Math.cos(a) * rr, jy + Math.sin(a) * rr); }
  c.closePath(); c.fill();
  c.fillText(tier, PAD + 24 + 62, py + 61);
  const cnt = `${String(t.index + 1).padStart(2, "0")} / ${String(t.count).padStart(2, "0")}`;
  c.font = font(600, 26);
  const cw = c.measureText(cnt).width + 44;
  c.fillStyle = "rgba(0,0,0,.4)";
  rounded(c, W - PAD - 24 - cw, py + 24, cw, 58, 29);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.3)";
  c.stroke();
  c.fillStyle = "#fff";
  c.fillText(cnt, W - PAD - 24 - cw + 22, py + 62);
  c.letterSpacing = "0px";

  // event name on the picture
  c.fillStyle = "#fff";
  c.font = font(700, 54);
  c.shadowColor = "rgba(0,0,0,.45)";
  c.shadowBlur = 16;
  titleLines.forEach((l, k) => c.fillText(l, PAD + 36, py + ph - 44 - (titleLines.length - 1 - k) * 64));
  c.shadowBlur = 0;

  // place + details grid
  c.fillStyle = "rgba(0,0,0,.5)";
  c.font = font(400, 31);
  c.fillText(fit(c, t.place, inner - 40), PAD + 24, placeY);
  const cells: [string, string][] = [
    ["Date", t.date], ["Starts", t.time], [t.seatLabel, t.seat],
    ["Guest", t.guest], ["Doors", t.doors], ["Paid", t.paid],
  ];
  const colW = (inner - 48) / 3;
  cells.forEach(([k, v], n) => {
    const col = n % 3;
    const y = gridY + Math.floor(n / 3) * 128;
    const x = col === 0 ? PAD + 24 : col === 1 ? PAD + 24 + colW * 1.5 : W - PAD - 24;
    c.textAlign = col === 0 ? "left" : col === 1 ? "center" : "right";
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

  // QR code (same payload as on screen), on clean white so it always scans
  const QRCode = (await import("qrcode")).default;
  const qr = QRCode.create(`hh:t:${t.ref}:${t.index + 1}`, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const qx = PAD + 24;
  const m = qs / (n + 2);
  c.fillStyle = "#fff";
  c.fillRect(qx, qy, qs, qs);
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
