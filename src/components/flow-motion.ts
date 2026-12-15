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
 * The small card shown while seats are held and once they are: a ring spins, then closes into a
 * green tick, "Seats on hold" and the seat numbers. Shared by the seat page and the hand-off below.
 */
export function holdCardHtml(seats: string[] = []) {
  return `<div data-card style="width:min(300px,calc(100vw - 48px));border-radius:22px;padding:26px 22px 22px;text-align:center;background:#16143f;box-shadow:inset 0 0 0 1px rgb(255 255 255/.1),0 30px 60px -20px rgb(0 0 0/.7);color:#fff">
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" style="display:block;margin:0 auto">
      <circle cx="28" cy="28" r="24" stroke="rgb(255 255 255/.12)" stroke-width="3"/>
      <circle data-dot cx="28" cy="28" r="24" fill="#22c55e" opacity="0" style="transform-box:fill-box;transform-origin:center;transform:scale(.6)"/>
      <circle data-arc class="bx-hold-arc" cx="28" cy="28" r="24" stroke="#f012b4" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="28 72" style="transform-box:fill-box;transform-origin:center"/>
      <path data-tick d="M19 28.5l6 6 12-13" pathLength="1" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>
    </svg>
    <div style="position:relative;height:22px;margin-top:16px">
      <p data-before style="position:absolute;inset:0;margin:0;font-size:15px;font-weight:600">Holding your seats…</p>
      <p data-after style="position:absolute;inset:0;margin:0;font-size:15px;font-weight:600;opacity:0">Seats on hold</p>
    </div>
    <div data-seats style="margin-top:10px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:24px;opacity:0">${seats
      .map((x) => `<span style="font-size:12px;font-weight:600;padding:3px 9px;border-radius:8px;background:rgb(255 255 255/.08);box-shadow:inset 0 0 0 1px rgb(255 255 255/.12)">${esc(x)}</span>`)
      .join("")}</div>
    <p data-note style="margin:12px 0 0;font-size:12px;color:rgb(255 255 255/.55)">Please don’t close this page</p>
  </div>`;
}

/**
 * Seats held → checkout, kept minimal: the holding card's ring closes into a green tick, it says
 * "Seats on hold" with the seat numbers and how long they're kept, then the Review page fades in.
 */
export function printTicket(t: TicketInfo, navigate: () => void) {
  if (calm()) return navigate();
  const root = layer();
  root.innerHTML = `<div data-bg style="position:absolute;inset:0;display:grid;place-items:center;background:rgb(11 11 43/.9)">${holdCardHtml(t.seats)}</div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const arc = q<SVGCircleElement>("data-arc"), dot = q<SVGCircleElement>("data-dot"), tick = q<SVGPathElement>("data-tick");
  const before = q<HTMLElement>("data-before"), after = q<HTMLElement>("data-after"), seats = q<HTMLElement>("data-seats"), note = q<HTMLElement>("data-note");

  // the spinning arc closes into a full ring...
  arc.classList.remove("bx-hold-arc");
  arc.animate([{ strokeDasharray: "28 72", transform: "rotate(-90deg)" }, { strokeDasharray: "100 0", transform: "rotate(270deg)" }], { duration: 420, easing: EASE, fill: "forwards" });
  // ...turns into a green disc with a tick
  dot.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 260, delay: 380, easing: "cubic-bezier(0.34, 1.5, 0.64, 1)", fill: "forwards" });
  arc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 420, fill: "forwards" });
  tick.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: 520, easing: "ease-out", fill: "forwards" });
  before.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 200, delay: 420, fill: "forwards" });
  after.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 260, delay: 480, easing: EASE, fill: "forwards" });
  seats.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 560, fill: "forwards" });
  note.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 420, fill: "forwards" }).finished.then(() => {
    note.textContent = "Held for 3 minutes · complete payment to book";
    note.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: "forwards" });
  });

  window.setTimeout(navigate, 1150);

  void new Promise((r) => window.setTimeout(r, 1200))
    .then(() => waitFor("[data-hold-target]", 3000))
    .then(async () => {
      flag("ticket");
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
      root.remove();
    });
}
