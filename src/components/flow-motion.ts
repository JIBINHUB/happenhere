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
 * Seats held → checkout. The seats you picked lift out of the map (leaving glowing outlines where
 * they were), glide to the middle and line up; a gradient-edged pill closes round them with a green
 * tick and a live countdown. On the Review page the pill stretches into the hold timer bar, the tick
 * flies into its clock, and the bar takes over.
 */
export function seatsToHold(seatEls: HTMLElement[], ids: string[], navigate: () => void, heldUntil = Date.now() + 180_000) {
  if (calm() || !seatEls.length) return navigate();
  const root = layer();
  const S = 38;
  const left = () => Math.max(0, Math.round((heldUntil - Date.now()) / 1000));
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  const edge = "linear-gradient(100deg,#7b2ff7,#f012b4 55%,#ff9a5e)";
  root.innerHTML = `
    <div data-bg style="position:absolute;inset:0;background:rgb(11 11 43/0);backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px)"></div>
    <div data-group style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:14px">
      <p data-top style="margin:0;font-size:11px;font-weight:600;letter-spacing:.6em;text-transform:uppercase;color:rgb(255 255 255/.65);opacity:0;white-space:nowrap">Seats on hold</p>
      <div data-pill style="position:relative;display:flex;align-items:center;gap:10px;height:60px;padding:0 18px 0 12px">
        <div data-pillbg style="position:absolute;inset:0;overflow:hidden;border-radius:30px;border:1.5px solid transparent;background:linear-gradient(#211d5c,#191648) padding-box,${edge} border-box;box-shadow:0 24px 50px -18px rgb(0 0 0/.8),0 0 44px -8px rgb(240 18 180/.5);clip-path:inset(0 50% 0 50% round 30px)">
          <div data-sheen style="position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgb(255 255 255/.16) 50%,transparent 65%);transform:translateX(-120%)"></div>
        </div>
        <svg data-check width="34" height="34" viewBox="0 0 34 34" fill="none" style="position:relative;transform:scale(0)">
          <circle cx="17" cy="17" r="17" fill="#22c55e"/>
          <path data-tick d="M10.5 17.5l4.5 4.5 8.5-9.5" pathLength="1" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>
        </svg>
        <div data-chips style="position:relative;display:flex;gap:6px">${ids
          .map(
            (id) =>
              `<span data-seat style="display:grid;place-items:center;width:${S}px;height:${S}px;border-radius:10px;background:#ff5a24;color:#fff;font-size:11.5px;font-weight:700;letter-spacing:.02em;box-shadow:0 8px 20px -6px rgb(255 90 36/.7)"><span data-id style="opacity:0">${esc(id)}</span></span>`,
          )
          .join("")}</div>
        <span data-clock style="position:relative;margin-left:4px;padding-left:12px;border-left:1px solid rgb(255 255 255/.14);font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;color:#fff;opacity:0">${fmt(left())}</span>
      </div>
      <p data-bottom style="margin:0;font-size:12px;color:rgb(255 255 255/.5);opacity:0">Complete payment before the timer ends</p>
    </div>`;
  const q = <T extends Element>(s: string) => root.querySelector(`[${s}]`) as T;
  const bg = q<HTMLElement>("data-bg"), group = q<HTMLElement>("data-group"), pill = q<HTMLElement>("data-pill"), pillbg = q<HTMLElement>("data-pillbg");
  const check = q<SVGSVGElement>("data-check"), tick = q<SVGPathElement>("data-tick"), top = q<HTMLElement>("data-top"), bottom = q<HTMLElement>("data-bottom");
  const clock = q<HTMLElement>("data-clock"), sheen = q<HTMLElement>("data-sheen"), chips = q<HTMLElement>("data-chips");
  const clones = [...root.querySelectorAll<HTMLElement>("[data-seat]")];
  const smooth = "cubic-bezier(0.65, 0, 0.35, 1)", pop = "cubic-bezier(0.34, 1.56, 0.64, 1)";
  const timer = window.setInterval(() => (clock.textContent = fmt(left())), 1000);

  bg.animate([{ background: "rgb(11 11 43/0)", backdropFilter: "blur(0px)" }, { background: "rgb(11 11 43/.62)", backdropFilter: "blur(10px)" }], { duration: 460, easing: "ease-out", fill: "forwards" });

  // the seats are picked up: each leaves a glowing outline in its place on the map
  const slots = seatEls.map((el) => {
    const r = el.getBoundingClientRect();
    const o = document.createElement("div");
    o.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:8px;border:1.5px dashed rgb(240 18 180/.9);box-shadow:0 0 14px rgb(240 18 180/.55);opacity:0;pointer-events:none`;
    root.insertBefore(o, group);
    el.style.visibility = "hidden";
    return o;
  });
  slots.forEach((o, i) => o.animate([{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1)", offset: 0.4 }, { opacity: 0.6, transform: "scale(1)" }], { duration: 520, delay: 90 + i * 55, easing: "ease-out", fill: "forwards" }));

  // each seat lifts (with a shimmer), then glides into line in the middle
  let last = 0;
  clones.forEach((c, i) => {
    const from = seatEls[i]?.getBoundingClientRect();
    const to = c.getBoundingClientRect();
    const delay = 60 + i * 55;
    last = delay + 680;
    if (!from || !from.width) {
      c.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, delay: delay + 300, fill: "both" });
      return;
    }
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s0 = from.width / to.width;
    c.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s0})`, borderRadius: "8px", filter: "brightness(1)" },
        { transform: `translate(${dx}px, ${dy - 18}px) scale(${s0 * 1.3}) rotate(-4deg)`, offset: 0.24, borderRadius: "8px", filter: "brightness(1.35)" },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 30}px) scale(1.12) rotate(3deg)`, offset: 0.66, borderRadius: "10px", filter: "brightness(1.1)" },
        { transform: "translate(0,0) scale(1) rotate(0deg)", borderRadius: "10px", filter: "brightness(1)" },
      ],
      { duration: 680, delay, easing: smooth, fill: "both" },
    );
  });
  // the pill closes round them, the seats become labelled chips, the tick and countdown arrive
  const T = last - 140;
  clones.forEach((c, i) => {
    c.animate(
      [{ background: "#ff5a24", boxShadow: "0 8px 20px -6px rgb(255 90 36/.7)" }, { background: "rgb(255 255 255/.09)", boxShadow: "inset 0 0 0 1px rgb(255 255 255/.18)" }],
      { duration: 320, delay: T + 140 + i * 40, fill: "forwards" },
    );
    c.querySelector("[data-id]")!.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 260, delay: T + 220 + i * 40, fill: "forwards" });
  });
  pillbg.animate([{ clipPath: "inset(0 50% 0 50% round 30px)" }, { clipPath: "inset(0 0% 0 0% round 30px)" }], { duration: 480, delay: T, easing: EASE, fill: "forwards" });
  check.animate([{ transform: "scale(0) rotate(-90deg)" }, { transform: "scale(1) rotate(0deg)" }], { duration: 380, delay: T + 220, easing: pop, fill: "forwards" });
  tick.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: T + 440, easing: "ease-out", fill: "forwards" });
  clock.animate([{ opacity: 0, transform: "translateX(-6px)" }, { opacity: 1, transform: "translateX(0)" }], { duration: 300, delay: T + 380, easing: EASE, fill: "forwards" });
  sheen.animate([{ transform: "translateX(-120%)" }, { transform: "translateX(120%)" }], { duration: 800, delay: T + 520, easing: "ease-in-out", fill: "forwards" });
  top.animate([{ opacity: 0, letterSpacing: ".6em" }, { opacity: 1, letterSpacing: ".22em" }], { duration: 520, delay: T + 240, easing: EASE, fill: "forwards" });
  bottom.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 300, delay: T + 420, easing: EASE, fill: "forwards" });
  slots.forEach((o) => o.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 300, delay: T + 300, fill: "forwards" }));

  const go = T + 1250;
  window.setTimeout(() => {
    flag("ticket"); // the Review page rises in behind the soft blur
    navigate();
  }, go);

  const finish = () => {
    window.clearInterval(timer);
    root.remove();
    seatEls.forEach((el) => (el.style.visibility = ""));
  };

  void new Promise((r) => window.setTimeout(r, go + 60))
    .then(() => waitFor("[data-hold-banner]", 3000))
    .then(async (banner) => {
      if (!banner) {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.catch(() => {});
        return finish();
      }
      banner.style.opacity = "0";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); // let the page settle
      const to = banner.getBoundingClientRect(), from = pillbg.getBoundingClientRect();
      const icon = banner.querySelector<HTMLElement>("[data-hold-target]");
      // a shell takes the pill's place and stretches into the timer bar
      const shell = document.createElement("div");
      shell.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;border-radius:30px;border:1.5px solid transparent;background:linear-gradient(#211d5c,#191648) padding-box,${edge} border-box;box-shadow:0 0 44px -8px rgb(240 18 180/.5)`;
      root.insertBefore(shell, group);
      pillbg.style.visibility = "hidden";
      const D = 560;
      top.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
      bottom.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
      chips.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.9)" }], { duration: 220, fill: "forwards" });
      clock.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
      bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D, easing: "ease-out", fill: "forwards" });
      shell.animate(
        [
          { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: "30px", boxShadow: "0 0 44px -8px rgb(240 18 180/.5)" },
          { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: "18px", boxShadow: "0 0 0 0 rgb(240 18 180/0)" },
        ],
        { duration: D, easing: EASE, fill: "forwards" },
      );
      // the green tick flies into the bar's clock icon
      if (icon) {
        const a = check.getBoundingClientRect(), b = icon.getBoundingClientRect();
        check.animate(
          [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${b.width / a.width})` }],
          { duration: D, easing: EASE, fill: "forwards" },
        );
      }
      await new Promise((r) => window.setTimeout(r, D - 120));
      banner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" }).finished.finally(() => (banner.style.opacity = ""));
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
      finish();
    });
}
