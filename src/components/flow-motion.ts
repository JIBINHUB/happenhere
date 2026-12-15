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

/**
 * Brittix ticket-seat: an upright ticket (notch at the top, tear line) whose lower half folds
 * forward into a seat; legs grow and it stands on a soft shadow. `id` keeps gradient ids unique.
 */
export function seatTicketSvg(id: string) {
  const o = (x: number, y: number) => `transform-box:view-box;transform-origin:${x}px ${y}px`;
  return `<svg data-icon width="120" height="120" viewBox="0 0 120 120" fill="none" style="overflow:visible" aria-hidden="true">
    <defs>
      <linearGradient id="bxB${id}" x1="49" y1="10" x2="71" y2="62" gradientUnits="userSpaceOnUse"><stop stop-color="#9b5cff"/><stop offset="1" stop-color="#f012b4"/></linearGradient>
      <linearGradient id="bxS${id}" x1="49" y1="62" x2="105" y2="84" gradientUnits="userSpaceOnUse"><stop stop-color="#e0119f"/><stop offset="1" stop-color="#ff8a4c"/></linearGradient>
    </defs>
    <ellipse data-shadow cx="76" cy="110" rx="36" ry="4" fill="rgb(255 255 255/.1)" style="${o(76, 110)};transform:scaleX(0)"/>
    <g data-legs fill="#ff9a5e">
      <rect x="51" y="62" width="3.5" height="46" rx="1.5" style="${o(52, 62)};transform:scaleY(0)"/>
      <rect x="75" y="84" width="3.5" height="24" rx="1.5" style="${o(76, 84)};transform:scaleY(0)"/>
      <rect x="99" y="84" width="3.5" height="24" rx="1.5" style="${o(100, 84)};transform:scaleY(0)"/>
    </g>
    <g data-ticket>
      <path data-corner d="M49 62H71V84A22 22 0 0 1 49 62Z" fill="url(#bxS${id})" opacity="0"/>
      <path d="M49 10H55A5 5 0 0 0 65 10H71V62H49Z" fill="url(#bxB${id})"/>
      <path d="M52 24H68" stroke="rgb(255 255 255/.75)" stroke-width="1.4" stroke-dasharray="2.5 2.5"/>
      <path data-fold d="M49 62H71V96H65A5 5 0 0 0 55 96H49Z" fill="url(#bxS${id})" style="${o(71, 62)}"/>
    </g>
  </svg>`;
}

/**
 * Seats held → checkout. Continues the "Holding your seats…" ticket: its lower half folds into a
 * seat, legs grow, the words change to "Seats on hold"; then the seat shrinks into the hold timer
 * on the Review page while that page rises in.
 */
export function printTicket(t: TicketInfo, navigate: () => void) {
  if (calm()) return navigate();
  const root = layer();
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:rgb(11 11 43/.9)"></div>
    <div style="position:absolute;inset:0;display:grid;place-items:center">
      <div style="display:flex;flex-direction:column;align-items:center;gap:16px">
        ${seatTicketSvg("f")}
        <div style="position:relative;height:40px;width:280px;text-align:center">
          <p data-before style="position:absolute;inset:0;font-size:13px;letter-spacing:.08em;color:rgb(255 255 255/.7)">Holding your seats…</p>
          <div data-after style="position:absolute;inset:0;opacity:0;transform:translateY(6px)">
            <p style="font-size:15px;font-weight:600;color:#fff">Seats on hold ✓</p>
            <p style="margin-top:3px;font-size:12px;color:rgb(255 255 255/.55)">${t.seats.map(esc).join(" · ")} · ${esc(t.total)}</p>
          </div>
        </div>
      </div>
    </div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q<HTMLElement>("data-bg"), icon = q<SVGSVGElement>("data-icon"), fold = q<SVGPathElement>("data-fold"), corner = q<SVGPathElement>("data-corner");
  const shadow = q<SVGEllipseElement>("data-shadow"), before = q<HTMLElement>("data-before"), after = q<HTMLElement>("data-after");
  const legs = [...root.querySelectorAll<SVGRectElement>("[data-legs] rect")];
  const bounce = "cubic-bezier(0.34, 1.4, 0.64, 1)";

  // the ticket's lower half folds forward into a seat...
  fold.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-90deg)" }], { duration: 560, delay: 120, easing: bounce, fill: "forwards" });
  corner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 520, fill: "forwards" });
  // ...legs grow one after another and it lands on its shadow
  legs.forEach((l, i) => l.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 300, delay: 620 + i * 70, easing: bounce, fill: "forwards" }));
  shadow.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 360, delay: 640, easing: EASE, fill: "forwards" });
  icon.animate([{ transform: "translateY(0)" }, { transform: "translateY(-6px)", offset: 0.5 }, { transform: "translateY(0)" }], { duration: 420, delay: 760, easing: "ease-in-out" });
  before.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 240, delay: 700, fill: "forwards" });
  after.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 320, delay: 820, easing: EASE, fill: "forwards" });

  window.setTimeout(navigate, 1500);

  void new Promise((r) => window.setTimeout(r, 1550))
    .then(() => waitFor("[data-hold-target]", 3000))
    .then(async (target) => {
      flag("ticket");
      after.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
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
        target.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, easing: bounce }).finished.finally(() => { target.style.opacity = ""; });
        await icon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.catch(() => {});
      } else {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.catch(() => {});
      }
      root.remove();
    });
}
