import { WORDMARK_LETTERS, WORDMARK_VIEWBOX } from "./wordmark-paths";
"use client";

/**
 * Booking-flow motion (home poster → event page → seats → checkout), like a native movie-ticket app:
 * - flyPoster: the tapped poster lifts off the carousel and flies into the event page's poster,
 *   while the page's details rise up underneath it one after another.
 * - circleOpen: the "Get tickets" button grows into a dark circle that fills the screen and opens the
 *   seat map, where the stage lights up and the rows fade in from the front.
 * The new page flags itself with html[data-flow] so its CSS entrance (globals.css) only runs after these.
 * Reduced-motion visitors just navigate.
 */

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function flag(name: string) {
  const root = document.documentElement;
  root.dataset.flow = name;
  window.setTimeout(() => {
    if (root.dataset.flow === name) delete root.dataset.flow;
  }, 2800);
}

/** Wait until the new page has drawn the element, then hand it over (or give up after a while). */
function waitFor(selector: string, ms = 2200): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = () => {
      const el = document.querySelector<HTMLElement>(selector);
      if (el && el.getBoundingClientRect().width > 0) return resolve(el);
      if (performance.now() - start > ms) return resolve(null);
      window.setTimeout(tick, 40);
    };
    tick();
  });
}

function layer() {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = "position:fixed;inset:0;z-index:200;pointer-events:none;";
  document.body.appendChild(el);
  return el;
}

export function flyPoster(card: HTMLElement, navigate: () => void) {
  if (calm()) return navigate();
  const img = card.querySelector("img");
  const r = card.getBoundingClientRect();
  const root = layer();

  // the page behind dims to our navy while the poster lifts
  const scrim = document.createElement("div");
  scrim.style.cssText = "position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 0%,rgb(240 18 180/.18),transparent 60%),#0b0b2b;opacity:0;";
  root.appendChild(scrim);

  const ghost = document.createElement("div");
  ghost.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:28px;overflow:hidden;background:#14123a;box-shadow:0 40px 80px -20px rgb(0 0 0/.7);will-change:transform,left,top,width,height,border-radius;`;
  if (img) {
    const pic = img.cloneNode() as HTMLImageElement;
    pic.removeAttribute("loading");
    pic.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
    ghost.appendChild(pic);
  }
  root.appendChild(ghost);

  scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out", fill: "forwards" });
  // first leg: lift and grow towards where the event poster will be
  const vw = window.innerWidth;
  const w = Math.min(vw, 560);
  const lift = ghost.animate(
    [
      { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: "28px", transform: "scale(1)" },
      { transform: "scale(1.04)", offset: 0.35 },
      { left: `${(vw - w) / 2}px`, top: "56px", width: `${w}px`, height: `${w * 1.25}px`, borderRadius: "24px", transform: "scale(1)" },
    ],
    { duration: 460, easing: EASE, fill: "forwards" },
  );

  window.setTimeout(navigate, 90);

  void waitFor("[data-hero-poster]").then(async (hero) => {
    flag("poster"); // the details start rising now, under the landing poster
    await lift.finished.catch(() => {});
    if (hero) {
      const h = hero.getBoundingClientRect();
      const now = ghost.getBoundingClientRect();
      const radius = getComputedStyle(hero).borderTopLeftRadius || "0px";
      await ghost
        .animate(
          [
            { left: `${now.left}px`, top: `${now.top}px`, width: `${now.width}px`, height: `${now.height}px`, borderRadius: "24px" },
            { left: `${h.left}px`, top: `${h.top}px`, width: `${h.width}px`, height: `${h.height}px`, borderRadius: radius },
          ],
          { duration: 300, easing: EASE, fill: "forwards" },
        )
        .finished.catch(() => {});
    }
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-out", fill: "forwards" });
    await ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 60, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    root.remove();
  });
}

export function circleOpen(from: HTMLElement, navigate: () => void) {
  if (calm()) return navigate();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const root = layer();
  root.dataset.flowCover = "seats"; // tells the seat map it was opened by this circle
  const disc = document.createElement("div");
  disc.style.cssText =
    "position:absolute;inset:0;background:radial-gradient(70% 45% at 50% 8%,rgb(240 18 180/.28),transparent 70%),radial-gradient(60% 40% at 50% 100%,rgb(123 47 247/.25),transparent 70%),#0b0b2b;";
  root.appendChild(disc);
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const grow = disc.animate([{ clipPath: `circle(${Math.max(r.height / 2, 20)}px at ${x}px ${y}px)` }, { clipPath: `circle(${far + 20}px at ${x}px ${y}px)` }], {
    duration: 560,
    easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    fill: "forwards",
  });
  window.setTimeout(navigate, 220);
  void Promise.all([grow.finished.catch(() => {}), waitFor("[data-seat-map]")]).then(async () => {
    flag("seats"); // stage and rows play their entrance as the dark circle lifts
    await disc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    root.remove();
  });
}

export type TicketInfo = { image: string; title: string; when: string; venue: string; seats: string[]; total: string };

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---------- Brittix ticket-seat: a white ticket that bends in a smooth curve into a chair ---------- */
const SEAT = { A: 48, B: 26, C: 26, h: 13, r: 5.5, a0: 78, turn: 83 };
type Pt = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;

/** Outline of the ticket bent by k (0 = flat ticket, 1 = chair), in local units starting at (0,0). */
function bend(k: number) {
  const { A, B, C, h, r, a0, turn } = SEAT;
  const L = A + B + C, step = 0.5;
  const c: Pt[] = [], ang: number[] = [];
  let x = 0, y = 0;
  for (let s = 0; s <= L + 1e-6; s += step) {
    const u = Math.min(Math.max(s - A, 0), B) / B;
    const a = rad(a0 - k * turn * u);
    c.push([x, y]); ang.push(a);
    x += Math.cos(a) * step; y += Math.sin(a) * step;
  }
  const n = (a: number): Pt => [-Math.sin(a), Math.cos(a)];
  const off = (i: number, d: number): Pt => { const v = n(ang[i]); return [c[i][0] + v[0] * d, c[i][1] + v[1] * d]; };
  const notch = (E: Pt, v1: Pt, inward: Pt): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI;
      out.push([E[0] + r * (Math.cos(t) * v1[0] + Math.sin(t) * inward[0]), E[1] + r * (Math.cos(t) * v1[1] + Math.sin(t) * inward[1])]);
    }
    return out;
  };
  const last = c.length - 1;
  const left = c.map((_, i) => off(i, h)), right = c.map((_, i) => off(i, -h));
  const nE = n(ang[last]), tE: Pt = [Math.cos(ang[last]), Math.sin(ang[last])];
  const n0 = n(ang[0]), t0: Pt = [Math.cos(ang[0]), Math.sin(ang[0])];
  const pts: Pt[] = [
    ...left,
    ...notch(c[last], nE, [-tE[0], -tE[1]]),
    ...right.reverse(),
    ...notch(c[0], [-n0[0], -n0[1]], t0),
  ];
  const at = (s: number) => Math.round(s / step);
  return { pts, left: c.map((_, i) => off(i, h)), at, perf: [off(at(13), h - 3), off(at(13), -(h - 3))] as [Pt, Pt] };
}

// Legs, floor and centring are worked out once from the finished chair
const FINAL = (() => {
  const f = bend(1);
  const back = f.left[f.at(SEAT.A + SEAT.B * 0.15)], front = f.left[f.at(SEAT.A + SEAT.B + SEAT.C - 5)];
  const floor = Math.max(back[1], front[1]) + 26;
  const legs = [
    { top: back, foot: [back[0] - 6, floor] as Pt },
    { top: front, foot: [front[0] + 6, floor] as Pt },
  ];
  const xs = [...f.pts.map((p) => p[0]), ...legs.map((l) => l.foot[0])], ys = [...f.pts.map((p) => p[1]), floor];
  const dx = 60 - (Math.min(...xs) + Math.max(...xs)) / 2, dy = 60 - (Math.min(...ys) + floor) / 2 + 4;
  return { legs, floor, dx, dy, cx: (Math.min(...xs) + Math.max(...xs)) / 2 };
})();

const pathOf = (k: number) => {
  const { pts, perf } = bend(k);
  return {
    d: "M" + pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L") + "Z",
    perf: `M${perf[0][0].toFixed(2)} ${perf[0][1].toFixed(2)}L${perf[1][0].toFixed(2)} ${perf[1][1].toFixed(2)}`,
  };
};

export function seatTicketSvg(_id: string) {
  const flat = pathOf(0);
  const leg = (l: (typeof FINAL.legs)[number], o: Pt, op: number) =>
    `<path d="M${l.top[0] + o[0]} ${l.top[1] + o[1]}L${l.foot[0] + o[0]} ${l.foot[1] + o[1]}" stroke="rgb(255 255 255/${op})" stroke-width="3.2" stroke-linecap="round" style="transform-box:view-box;transform-origin:${l.top[0] + o[0]}px ${l.top[1] + o[1]}px;transform:scale(0)"/>`;
  return `<svg data-icon width="180" height="180" viewBox="0 0 120 120" fill="none" style="overflow:visible" aria-hidden="true">
    <g transform="translate(${FINAL.dx.toFixed(2)} ${FINAL.dy.toFixed(2)})">
      <ellipse data-shadow cx="${FINAL.cx}" cy="${FINAL.floor + 1}" rx="40" ry="4.5" fill="rgb(255 255 255/.12)" style="transform-box:view-box;transform-origin:${FINAL.cx}px ${FINAL.floor}px;transform:scaleX(0)"/>
      <g data-legs>${FINAL.legs.map((l) => leg(l, [9, -4], 0.45)).join("")}${FINAL.legs.map((l) => leg(l, [0, 0], 1)).join("")}</g>
      <path data-shape d="${flat.d}" fill="#fff"/>
      <path data-perf d="${flat.perf}" stroke="#0b0b2b" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="3 3"/>
    </g>
  </svg>`;
}

/** Bends every ticket inside `root` from one curl amount to another (0 = flat ticket, 1 = chair). */
function bendTo(root: Element, from: number, to: number, dur: number, delay = 0, ease = (t: number) => 1 - Math.pow(1 - t, 3)) {
  const shapes = [...root.querySelectorAll<SVGPathElement>("[data-shape]")], perfs = [...root.querySelectorAll<SVGPathElement>("[data-perf]")];
  window.setTimeout(() => {
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min((now - start) / dur, 1);
      const p = pathOf(from + (to - from) * ease(t));
      shapes.forEach((el) => el.setAttribute("d", p.d));
      perfs.forEach((el) => el.setAttribute("d", p.perf));
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, delay);
}
const springy = (t: number) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/**
 * Seats held → checkout, Brittix ticket-seat style: the white ticket winds up, zooms toward you,
 * whooshes across the screen in big arcs with motion trails, swoops down and lands tilted, its
 * legs pop out with speed lines, it rocks and settles into a seat, and "Seats on hold" drops in.
 * Then the seat shrinks into the hold timer on the Review page while that page rises in.
 */
export function printTicket(t: TicketInfo, navigate: () => void) {
  if (calm()) return navigate();
  const root = layer();
  const fly = (extra: string) => `<div data-fly style="position:absolute;left:50%;top:50%;width:180px;height:180px;margin:-132px 0 0 -90px;${extra}">${seatTicketSvg("f")}</div>`;
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:rgb(11 11 43/.9)"></div>
    ${fly("opacity:0")}${fly("opacity:0")}${fly("")}
    <svg data-zip width="180" height="180" viewBox="0 0 120 120" fill="none" style="opacity:0;position:absolute;left:50%;top:50%;margin:-132px 0 0 -90px;overflow:visible" aria-hidden="true">
      <g stroke="#fff" stroke-width="2.4" stroke-linecap="round">
        <path d="M22 70l-9 7"/><path d="M28 86l-10 3"/><path d="M92 40l9-7"/><path d="M100 54l10-2"/>
      </g>
    </svg>
    <div style="position:absolute;left:0;right:0;top:50%;margin-top:78px;text-align:center;height:90px">
      <p data-before style="position:absolute;inset:0;font-size:13px;letter-spacing:.08em;color:rgb(255 255 255/.7)">Holding your seats…</p>
      <svg data-mark viewBox="${WORDMARK_VIEWBOX}" fill="#fff" style="position:absolute;left:50%;top:0;width:190px;margin-left:-95px;overflow:visible" aria-label="Brittix">
        ${WORDMARK_LETTERS.map((l, i) => `<path data-l="${i}" d="${l.d}" fill-rule="evenodd" style="opacity:0"/>`).join("")}
      </svg>
      <p data-sub style="position:absolute;left:0;right:0;top:66px;font-size:12.5px;letter-spacing:.04em;color:rgb(255 255 255/.6);opacity:0">Seats on hold · ${t.seats.map(esc).join(" · ")} · ${esc(t.total)}</p>
    </div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q<HTMLElement>("data-bg"), before = q<HTMLElement>("data-before");
  const [trail2, trail1, main] = [...root.querySelectorAll<HTMLElement>("[data-fly]")];
  const icon = main.querySelector<SVGSVGElement>("[data-icon]")!;
  const D = 3600; // the whole flight
  const k = D / 2100; // keeps the smaller steps in time with the slower flight
  const vw = Math.min(window.innerWidth, 900) / 100, vh = window.innerHeight / 100;
  // Path traced from the reference, frame by frame: [offset, x(vw), y(vh), scale, turn(deg), side(1 front / -1 back), easing]
  const path: [number, number, number, number, number, number, string][] = [
    [0, 0, 0, 1, 0, 1, "ease-in"],
    [0.07, 0, -3, 0.22, -12, -1, "ease-in-out"], // flips away, tiny and far off (back showing)
    [0.13, 0, -2, 0.4, 6, -0.3, "ease-in"], // spinning back round
    [0.2, 0, 2, 1.4, 0, 1, "ease-in"], // front again, rushing at you
    [0.27, 0, 34, 4.2, 0, 1, "linear"], // huge, sweeping past the bottom of the screen
    [0.3, 0, 90, 5, 0, 1, "step-end"],
    [0.31, 0, -4, 0.18, 30, 1, "ease-out"], // pops back in, tiny, in the middle
    [0.38, -26, 14, 0.55, -40, 1, "ease-in-out"], // tumbles left and down
    [0.44, 18, -30, 0.55, 55, -1, "ease-in-out"], // arcs up to the top right
    [0.5, 32, -6, 0.6, 170, -1, "ease-in-out"], // right side, upright
    [0.55, 14, 22, 0.58, 40, 1, "ease-in-out"], // lower right
    [0.6, -4, -8, 0.7, -20, -1, "ease-in-out"], // through the middle
    [0.65, -28, -30, 0.55, -60, 1, "ease-in-out"], // top left
    [0.7, -36, -4, 0.55, -105, 1, "ease-in-out"], // far left
    [0.75, -10, -26, 0.62, -160, -1, "ease-in-out"], // over the top
    [0.8, 0, -14, 1.3, -12, 1, "cubic-bezier(.5,0,.8,.4)"], // drops straight down
    [0.85, 0, 0, 1.6, -30, 1, "cubic-bezier(.2,.8,.3,1)"], // lands big and tilted
    [0.91, 0, -3, 1.6, 6, 1, "ease-in-out"], // rocks upright
    [0.96, 0, 0, 1, 18, 1, "ease-in-out"], // shrinks and leans back
    [1, 0, 0, 1, 0, 1, "ease"],
  ];
  const tf = (x: number, y: number, s: number, r: number, side: number) =>
    `translate(${(x * vw).toFixed(0)}px, ${(y * vh).toFixed(0)}px) rotate(${r}deg) scale(${(s * side).toFixed(3)}, ${s})`;
  const flight: Keyframe[] = path.map(([offset, x, y, s, r, side, easing]) => ({ offset, transform: tf(x, y, s, r, side), easing }));
  const shown: Keyframe[] = [{ offset: 0, opacity: 1 }, { offset: 0.295, opacity: 1 }, { offset: 0.3, opacity: 0 }, { offset: 0.31, opacity: 0 }, { offset: 0.315, opacity: 1 }, { offset: 1, opacity: 1 }];
  // the back of the ticket is lilac, so every flip reads
  const side: Keyframe[] = path.map(([offset, , , , , sd]) => ({ offset, fill: sd < 0 ? "#c9c2ff" : "#ffffff" }));
  main.animate(flight, { duration: D, fill: "forwards" });
  main.animate(shown, { duration: D, fill: "forwards" });
  main.querySelectorAll("[data-shape]").forEach((el) => el.animate(side, { duration: D, fill: "forwards" }));
  // motion trails follow while it tumbles round the screen
  [trail1, trail2].forEach((el, i) => {
    el.animate(flight, { duration: D, delay: 60 * (i + 1), fill: "forwards" });
    el.querySelectorAll("[data-shape]").forEach((sh) => sh.animate(side, { duration: D, delay: 60 * (i + 1), fill: "forwards" }));
    el.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.33 }, { opacity: i ? 0.14 : 0.3, offset: 0.37 }, { opacity: i ? 0.14 : 0.3, offset: 0.74 }, { opacity: 0, offset: 0.79 }, { opacity: 0 }],
      { duration: D, fill: "forwards" },
    );
  });
  // flat while it flips and rushes past, curled while it tumbles, then bends fully into a seat as it lands
  bendTo(root, 0, 0.6, 220 * k, D * 0.31);
  bendTo(root, 0.6, 0.35, 260 * k, D * 0.75);
  bendTo(root, 0.35, 1, 420 * k, D * 0.8, springy);
  // legs pop out with speed lines; the shadow spreads
  const pop = "cubic-bezier(0.34, 1.6, 0.64, 1)";
  main.querySelectorAll<SVGPathElement>("[data-legs] path").forEach((l, i) =>
    l.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 260 * k, delay: D * 0.85 + (i % 2) * 60 * k, easing: pop, fill: "forwards" }),
  );
  q<SVGSVGElement>("data-zip").animate(
    [{ opacity: 0, transform: "rotate(-30deg) scale(1.2)" }, { opacity: 1, transform: "rotate(-30deg) scale(1.6)", offset: 0.3 }, { opacity: 0, transform: "rotate(-30deg) scale(1.9)" }],
    { duration: 420 * k, delay: D * 0.85, easing: "ease-out", fill: "forwards" },
  );
  main.querySelector("[data-shadow]")!.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 420 * k, delay: D * 0.89, easing: EASE, fill: "forwards" });
  // logo: "Britt" fades in grey then turns white; "ix" drops in lower and settles beside it
  const letters = [...root.querySelectorAll<SVGPathElement>("[data-l]")];
  const T0 = D * 0.93;
  letters.slice(0, 5).forEach((l) =>
    l.animate([{ opacity: 0, fill: "rgb(255 255 255 / .35)", transform: "translateY(18px)" }, { opacity: 1, fill: "rgb(255 255 255 / .45)", transform: "translateY(0)", offset: 0.5 }, { opacity: 1, fill: "#fff", transform: "translateY(0)" }], { duration: 640, delay: T0, easing: EASE, fill: "forwards" }),
  );
  letters.slice(5).forEach((l, i) =>
    l.animate(
      [{ opacity: 0, transform: "translate(40px, 60px)" }, { opacity: 1, transform: "translate(0, 26px)", offset: 0.45 }, { opacity: 1, transform: "translate(0, -8px)", offset: 0.75 }, { opacity: 1, transform: "translate(0, 0)" }],
      { duration: 620, delay: T0 + 280 + i * 70, easing: "ease-out", fill: "forwards" },
    ),
  );
  q<HTMLElement>("data-sub").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: T0 + 900, fill: "forwards" });

  window.setTimeout(navigate, D + 1300);

  void new Promise((r) => window.setTimeout(r, D + 1350))
    .then(() => waitFor("[data-hold-target]", 3000))
    .then(async (target) => {
      flag("ticket");
      root.querySelectorAll<Element>("[data-mark],[data-sub]").forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }));
      bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 100, easing: "ease-out", fill: "forwards" });
      if (target) {
        const from = icon.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const s = to.height / from.height;
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        target.style.opacity = "0";
        await icon
          .animate([{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }], { duration: 560, easing: EASE, fill: "forwards" })
          .finished.catch(() => {});
        target.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, easing: pop }).finished.finally(() => { target.style.opacity = ""; });
        await icon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.catch(() => {});
      } else {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.catch(() => {});
      }
      root.remove();
    });
}
