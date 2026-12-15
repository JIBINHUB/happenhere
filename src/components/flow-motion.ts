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
 * Seats held → checkout. The seats you picked lift off the map, glide to the middle of the screen
 * and line up; a glass pill closes around them with a green tick and "Seats on hold"; then the pill
 * slides into the hold timer on the Review page as that page rises in.
 */
export function seatsToHold(seatEls: HTMLElement[], ids: string[], navigate: () => void) {
  if (calm() || !seatEls.length) return navigate();
  const root = layer();
  const S = 38;
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:rgb(11 11 43/0);backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px)"></div>
    <div data-group style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:12px">
      <p data-top style="margin:0;font-size:11px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:rgb(255 255 255/.6);opacity:0">Seats on hold</p>
      <div data-pill style="position:relative;display:flex;align-items:center;gap:10px;height:58px;padding:0 12px 0 11px">
        <div data-pillbg style="position:absolute;inset:0;border-radius:29px;border:1.5px solid transparent;background:linear-gradient(#211d5c,#191648) padding-box,linear-gradient(100deg,#7b2ff7,#f012b4 55%,#ff9a5e) border-box;box-shadow:0 24px 50px -18px rgb(0 0 0/.8),0 0 44px -8px rgb(240 18 180/.5);clip-path:inset(0 50% 0 50% round 29px)"></div>
        <svg data-check width="34" height="34" viewBox="0 0 34 34" fill="none" style="position:relative;transform:scale(0)">
          <circle cx="17" cy="17" r="17" fill="#22c55e"/>
          <path data-tick d="M10.5 17.5l4.5 4.5 8.5-9.5" pathLength="1" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>
        </svg>
        <div style="position:relative;display:flex;gap:6px">${ids
          .map(
            (id) =>
              `<span data-seat style="display:grid;place-items:center;width:${S}px;height:${S}px;border-radius:10px;background:#ff5a24;color:#fff;font-size:11.5px;font-weight:700;letter-spacing:.02em;box-shadow:0 8px 20px -6px rgb(255 90 36/.7)"><span data-id style="opacity:0">${esc(id)}</span></span>`,
          )
          .join("")}</div>
      </div>
      <p data-bottom style="margin:0;font-size:12px;color:rgb(255 255 255/.5);opacity:0">Held for 3 minutes · complete payment to book</p>
    </div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q<HTMLElement>("data-bg"), group = q<HTMLElement>("data-group"), pillbg = q<HTMLElement>("data-pillbg"), check = q<SVGSVGElement>("data-check");
  const tick = q<SVGPathElement>("data-tick"), top = q<HTMLElement>("data-top"), bottom = q<HTMLElement>("data-bottom");
  const clones = [...root.querySelectorAll<HTMLElement>("[data-seat]")];
  const smooth = "cubic-bezier(0.65, 0, 0.35, 1)";

  bg.animate([{ background: "rgb(11 11 43/0)", backdropFilter: "blur(0px)" }, { background: "rgb(11 11 43/.62)", backdropFilter: "blur(10px)" }], { duration: 420, easing: "ease-out", fill: "forwards" });

  // each seat lifts off the map, then glides into line in the middle
  seatEls.forEach((el) => (el.style.visibility = "hidden"));
  let last = 0;
  clones.forEach((c, i) => {
    const from = seatEls[i]?.getBoundingClientRect();
    const to = c.getBoundingClientRect();
    const delay = 60 + i * 55;
    last = delay + 640;
    if (!from || !from.width) {
      c.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, delay: delay + 300, fill: "both" });
      return;
    }
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s0 = from.width / to.width;
    c.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s0})`, borderRadius: "8px" },
        { transform: `translate(${dx}px, ${dy - 16}px) scale(${s0 * 1.25})`, offset: 0.22, borderRadius: "8px" },
        { transform: "translate(0,0) scale(1)", borderRadius: "10px" },
      ],
      { duration: 640, delay, easing: smooth, fill: "both" },
    );
  });
  // the seats turn into labelled chips as the pill closes round them
  const T = last - 120;
  clones.forEach((c, i) => {
    c.animate(
      [{ background: "#ff5a24", boxShadow: "0 8px 20px -6px rgb(255 90 36/.7)" }, { background: "rgb(255 255 255/.09)", boxShadow: "inset 0 0 0 1px rgb(255 255 255/.18)" }],
      { duration: 320, delay: T + 120 + i * 40, fill: "forwards" },
    );
    c.querySelector("[data-id]")!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: T + 200 + i * 40, fill: "forwards" });
  });
  pillbg.animate([{ clipPath: "inset(0 50% 0 50% round 29px)" }, { clipPath: "inset(0 0% 0 0% round 29px)" }], { duration: 460, delay: T, easing: EASE, fill: "forwards" });
  check.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 340, delay: T + 220, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
  tick.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: T + 400, easing: "ease-out", fill: "forwards" });
  top.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 300, delay: T + 300, easing: EASE, fill: "forwards" });
  bottom.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 300, delay: T + 380, easing: EASE, fill: "forwards" });

  const go = T + 1150;
  window.setTimeout(navigate, go);

  void new Promise((r) => window.setTimeout(r, go + 60))
    .then(() => waitFor("[data-hold-banner]", 3000))
    .then(async (target) => {
      flag("ticket");
      top.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
      bottom.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
      bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, delay: 80, easing: "ease-out", fill: "forwards" });
      const pill = q<HTMLElement>("data-pill");
      if (target) {
        const from = pill.getBoundingClientRect(), to = target.getBoundingClientRect();
        const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const sc = Math.min(to.width / from.width, to.height / from.height, 1);
        target.style.opacity = "0";
        await pill.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${sc})`, opacity: 0.2 }], { duration: 520, easing: EASE, fill: "forwards" }).finished.catch(() => {});
        target.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "scale(1)" }], { duration: 280, easing: "ease-out" }).finished.finally(() => { target.style.opacity = ""; });
      }
      await group.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.catch(() => {});
      root.remove();
      seatEls.forEach((el) => (el.style.visibility = ""));
    });
}
