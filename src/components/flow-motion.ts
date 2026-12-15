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
 * Seats held → checkout: a quiet, minimal ticket rises, a perforation line draws across it and
 * "Seats held" ticks in; then it glides into the ticket on the Review page.
 */
export function printTicket(t: TicketInfo, navigate: () => void) {
  if (calm()) return navigate();
  const root = layer();
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:#0b0b2b;opacity:0"></div>
    <div style="position:absolute;left:50%;top:30%;width:min(320px,calc(100vw - 48px));transform:translateX(-50%)">
      <div data-ticket style="position:relative;border-radius:18px;background:rgb(255 255 255/.05);box-shadow:inset 0 0 0 1px rgb(255 255 255/.14);color:#fff;opacity:0;transform:translateY(24px)">
        <div style="padding:18px 18px 14px">
          <div style="font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:rgb(255 255 255/.5)">${esc(t.when)}</div>
          <div style="margin-top:6px;font-size:16px;font-weight:600;line-height:1.25;letter-spacing:-.02em">${esc(t.title)}</div>
        </div>
        <div style="position:relative;height:14px">
          <span style="position:absolute;left:-7px;top:0;width:14px;height:14px;border-radius:50%;background:#0b0b2b;box-shadow:inset -1px 0 0 rgb(255 255 255/.14)"></span>
          <span style="position:absolute;right:-7px;top:0;width:14px;height:14px;border-radius:50%;background:#0b0b2b;box-shadow:inset 1px 0 0 rgb(255 255 255/.14)"></span>
          <span data-perf style="position:absolute;left:14px;right:14px;top:6px;border-top:1.5px dashed rgb(255 255 255/.25);transform:scaleX(0);transform-origin:left"></span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px 16px">
          <div style="font-size:13px;font-weight:600;letter-spacing:.02em">${t.seats.map(esc).join("  ·  ")}</div>
          <div style="font-size:15px;font-weight:600">${esc(t.total)}</div>
        </div>
      </div>
      <div data-held style="margin-top:14px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:12.5px;color:rgb(255 255 255/.7);opacity:0">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="rgb(255 255 255/.35)"/><path data-tick d="M4.8 8.2l2.1 2.1 4.3-4.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="12" stroke-dashoffset="12"/></svg>
        Seats held
      </div>
    </div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q<HTMLElement>("data-bg"), ticket = q<HTMLElement>("data-ticket"), perf = q<HTMLElement>("data-perf"), held = q<HTMLElement>("data-held"), tick = q<SVGPathElement>("data-tick");

  bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "forwards" });
  ticket.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 480, delay: 120, easing: EASE, fill: "forwards" });
  perf.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 380, delay: 480, easing: EASE, fill: "forwards" });
  held.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 760, fill: "forwards" });
  tick.animate([{ strokeDashoffset: 12 }, { strokeDashoffset: 0 }], { duration: 320, delay: 800, easing: "ease-out", fill: "forwards" });

  window.setTimeout(() => {
    held.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
    navigate();
  }, 1250);

  void new Promise((r) => window.setTimeout(r, 1300))
    .then(() => waitFor("[data-ticket-target]", 3000))
    .then(async (target) => {
      flag("ticket");
      const from = ticket.getBoundingClientRect();
      if (target) {
        target.style.opacity = "0";
        const to = target.getBoundingClientRect();
        const s = to.width / from.width;
        const dx = to.left - from.left;
        const dy = to.top - from.top;
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 120, easing: "ease-out", fill: "forwards" });
        await ticket
          .animate(
            [
              { transform: "translate(0,0) scale(1)", transformOrigin: "0 0" },
              { transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: "0 0", opacity: 0.6 },
            ],
            { duration: 520, easing: EASE, fill: "forwards" },
          )
          .finished.catch(() => {});
        target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "forwards" }).finished.finally(() => { target.style.opacity = ""; });
        await ticket.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished.catch(() => {});
      } else {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.catch(() => {});
      }
      root.remove();
    });
}
