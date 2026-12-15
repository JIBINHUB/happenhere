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
 * Seats held → checkout: a Brittix ticket prints out of a glowing slot, a shine runs across it and a
 * "SEATS HELD" stamp lands; then it flies into the ticket on the Review page while that page rises in.
 */
export function printTicket(t: TicketInfo, navigate: () => void) {
  if (calm()) return navigate();
  const root = layer();
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 38%,rgb(240 18 180/.22),transparent 70%),radial-gradient(50% 35% at 50% 100%,rgb(123 47 247/.25),transparent 70%),#0b0b2b;opacity:0"></div>
    <div data-stage style="position:absolute;left:50%;top:22%;width:min(360px,calc(100vw - 40px));transform:translateX(-50%)">
      <div data-slot style="position:relative;z-index:2;height:14px;border-radius:999px;background:#05051a;box-shadow:inset 0 2px 4px rgb(0 0 0/.8),0 0 0 1px rgb(255 255 255/.08),0 0 28px rgb(240 18 180/.55);transform:scaleX(0)">
        <div style="position:absolute;inset:5px 14px;border-radius:999px;background:linear-gradient(90deg,#7b2ff7,#f012b4 55%,#ff9a5e);filter:blur(1px)"></div>
      </div>
      <div data-clip style="position:relative;margin:-7px 12px 0;overflow:hidden;padding-bottom:40px">
        <div data-ticket style="position:relative;transform:translateY(-104%);border-radius:0 0 20px 20px;overflow:hidden;background:linear-gradient(160deg,#211d5c,#15123d 60%,#100d30);box-shadow:0 30px 60px -20px rgb(0 0 0/.8),inset 0 0 0 1px rgb(255 255 255/.1);color:#fff;font-family:inherit">
          <div style="height:4px;background:linear-gradient(90deg,#7b2ff7,#f012b4 55%,#ff9a5e)"></div>
          <div style="display:flex;gap:14px;padding:16px 16px 14px">
            <img src="${esc(t.image)}" alt="" style="width:64px;height:88px;object-fit:cover;border-radius:10px;flex:none;background:#1b1850;border:1px solid rgb(255 255 255/.12)">
            <div style="min-width:0;flex:1">
              <div style="font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:rgb(255 255 255/.55);font-weight:600">Brittix · Admit ${t.seats.length || 1}</div>
              <div style="margin-top:4px;font-size:16px;font-weight:600;line-height:1.2;letter-spacing:-.02em">${esc(t.title)}</div>
              <div style="margin-top:6px;font-size:12px;color:rgb(255 255 255/.7)">${esc(t.when)}</div>
              <div style="font-size:11.5px;color:rgb(255 255 255/.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.venue)}</div>
            </div>
          </div>
          <div style="position:relative;height:18px">
            <span style="position:absolute;left:-9px;top:0;width:18px;height:18px;border-radius:50%;background:#0b0b2b"></span>
            <span style="position:absolute;right:-9px;top:0;width:18px;height:18px;border-radius:50%;background:#0b0b2b"></span>
            <span style="position:absolute;left:14px;right:14px;top:8px;border-top:2px dashed rgb(255 255 255/.18)"></span>
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:6px 16px 16px">
            <div style="display:flex;flex-wrap:wrap;gap:5px">${t.seats.map((s) => `<span style="font-size:12px;font-weight:600;padding:3px 8px;border-radius:8px;background:rgb(255 255 255/.09);border:1px solid rgb(255 255 255/.16)">${esc(s)}</span>`).join("")}</div>
            <div style="font-size:22px;font-weight:600;letter-spacing:-.02em">${esc(t.total)}</div>
          </div>
          <div data-shine style="position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgb(255 255 255/.28) 50%,transparent 65%);transform:translateX(-120%)"></div>
          <div data-stamp style="position:absolute;right:14px;top:38px;padding:5px 10px;border:2px solid #fff;border-radius:8px;color:#fff;font-size:12px;font-weight:800;letter-spacing:.16em;transform:rotate(-12deg) scale(2.2);opacity:0;background:rgb(11 11 43/.55)">SEATS HELD</div>
        </div>
      </div>
    </div>`;
  const q = <T extends HTMLElement>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q("data-bg"), slot = q("data-slot"), ticket = q("data-ticket"), shine = q("data-shine"), stamp = q("data-stamp"), clip = q("data-clip");

  bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "forwards" });
  slot.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 380, delay: 120, easing: EASE, fill: "forwards" });
  // printing: the ticket feeds out of the slot in small steps, like a real printer
  ticket.animate(
    [
      { transform: "translateY(-104%)" },
      { transform: "translateY(-70%)", offset: 0.25 },
      { transform: "translateY(-62%)", offset: 0.32 },
      { transform: "translateY(-30%)", offset: 0.58 },
      { transform: "translateY(-24%)", offset: 0.64 },
      { transform: "translateY(0)" },
    ],
    { duration: 900, delay: 420, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" },
  );
  shine.animate([{ transform: "translateX(-120%)" }, { transform: "translateX(120%)" }], { duration: 650, delay: 1340, easing: "ease-in-out", fill: "forwards" });
  stamp.animate(
    [
      { transform: "rotate(-12deg) scale(2.2)", opacity: 0 },
      { transform: "rotate(-12deg) scale(0.92)", opacity: 1, offset: 0.7 },
      { transform: "rotate(-12deg) scale(1)", opacity: 1 },
    ],
    { duration: 300, delay: 1450, easing: "cubic-bezier(0.3, 1.4, 0.6, 1)", fill: "forwards" },
  );
  // tiny shake on the stamp's landing
  ticket.animate([{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 0" }], { duration: 160, delay: 1660, composite: "add" });

  window.setTimeout(() => {
    // tear off: the slot fades, the ticket is free to fly
    slot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
    clip.style.overflow = "visible";
    navigate();
  }, 1950);

  void new Promise((r) => window.setTimeout(r, 2000))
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
              { transform: "translateY(0) scale(1)", transformOrigin: "0 0" },
              { transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: "0 0" },
            ],
            { duration: 560, easing: EASE, fill: "forwards" },
          )
          .finished.catch(() => {});
        target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "forwards" }).finished.finally(() => { target.style.opacity = ""; });
        await ticket.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
      } else {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.catch(() => {});
      }
      root.remove();
    });
}
