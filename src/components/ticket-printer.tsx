"use client";

/**
 * A Brittix ticket printer seen from above (after the "Receipt Printer" idea by Aakash Mehra):
 * press PRINT and the feed motor whirs while the ticket rises out of the slot, top edge first.
 * The ticket printed is the real pass (children), so its QR code works the moment it's out.
 * Sounds are made with WebAudio (no files) and only play after the person taps PRINT.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Wordmark } from "./nav";

const SLOT = 44; // slot line, from the top of the printer
const BODY = 168; // printer height
const INSET = 16; // the ticket sits this far in from the printer's sides

const ZIGZAG_TOP = "conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) 50% / 12px 100%";
const ZIGZAG_SMALL = "conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) 50% / 7px 100%";

type Phase = "idle" | "printing" | "done";

export function TicketPrinter({ children, printKey, onPrinted }: { children: React.ReactNode; printKey: string; onPrinted?: () => void }) {
  const inner = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(0);
  const fullMV = useMotionValue(0);
  const frac = useMotionValue(0);
  const height = useTransform(() => frac.get() * fullMV.get());
  const [phase, setPhase] = useState<Phase>("idle");
  const [pressed, setPressed] = useState(false);
  const reduce = useReducedMotion();
  const run = useRef<{ stop: () => void } | null>(null);
  const loud = useRef(false); // sound only after a tap

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const set = () => { setFull(el.offsetHeight); fullMV.set(el.offsetHeight); };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fullMV]);

  const print = (withSound: boolean) => {
    run.current?.stop();
    if (reduce) { frac.set(1); setPhase("done"); return; }
    frac.set(0);
    setPhase("printing");
    const dur = 2.4;
    const quiet = withSound ? sfx.feed(dur) : () => {};
    const a = animate(frac, 1, { duration: dur, ease: [0.4, 0, 0.9, 1] });
    run.current = { stop: () => { a.stop(); quiet(); } };
    a.then(() => {
      if (frac.get() < 0.999) return;
      run.current = null;
      setPhase("done");
      if (withSound) sfx.done();
      onPrinted?.();
    });
  };

  // prints by itself when the page opens, and again when another ticket is chosen
  useEffect(() => {
    const canPlay = loud.current || (typeof navigator !== "undefined" && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === true);
    if (canPlay) sfx.unlock();
    const t = setTimeout(() => print(canPlay), 350);
    return () => { clearTimeout(t); run.current?.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printKey]);

  const press = () => {
    loud.current = true;
    sfx.unlock();
    sfx.button();
    setPressed(true);
    setTimeout(() => setPressed(false), 140);
    if (phase === "printing") { run.current?.stop(); run.current = null; setPhase("done"); }
    else setTimeout(() => print(true), 140);
  };

  return (
    <div className="relative" style={{ height: full + BODY - SLOT + 8 }}>
      {/* the ticket, coming up out of the slot */}
      <motion.div className="absolute z-10 overflow-hidden" style={{ left: INSET, right: INSET, bottom: BODY - SLOT, height }} aria-busy={phase === "printing"}>
        <div ref={inner} className="absolute inset-x-0 top-0" style={{ filter: "drop-shadow(0 10px 18px rgb(40 20 10 / .28))" }}>
          {children}
        </div>
      </motion.div>

      {/* the printer */}
      <div className="absolute inset-x-0 bottom-0" style={{ height: BODY }}>
        <div className="absolute inset-0 rounded-[36px]" style={{
          background: "linear-gradient(180deg,#f7f5f1 0%,#ece9e2 55%,#dcd7cd 100%)",
          boxShadow: "inset 0 2px 1px rgb(255 255 255/.95), inset 0 -6px 12px rgb(120 110 95/.2), 0 2px 3px rgb(60 40 30/.2), 0 26px 44px -10px rgb(70 25 5/.55)",
        }} />
        {/* lid seam */}
        <div className="absolute left-6 right-6 h-[2px] rounded" style={{ top: 78, background: "rgb(120 110 95/.25)", boxShadow: "0 1px 0 rgb(255 255 255/.8)" }} />
        {/* paper slot */}
        <div className="absolute rounded-full" style={{ left: INSET - 8, right: INSET - 8, top: SLOT - 7, height: 14, background: "linear-gradient(180deg,#1b1a18,#3a3833)", boxShadow: "inset 0 2px 3px rgb(0 0 0/.8), 0 1px 0 rgb(255 255 255/.85)" }} />
        {/* paper waiting in the slot */}
        {phase === "idle" && <div className="absolute bg-white" style={{ left: INSET, right: INSET, top: SLOT - 9, height: 9, WebkitMask: ZIGZAG_TOP, mask: ZIGZAG_TOP }} />}

        {/* Brittix mark, pressed into the plastic */}
        <div className="absolute left-7" style={{ top: 106 }}>
          <Wordmark className="h-[20px] w-auto text-[#26262a] [filter:drop-shadow(0_1px_0_rgb(255_255_255/.9))]" />
          <p className="mt-1.5 text-[8.5px] font-semibold uppercase tracking-[0.22em] text-[#8c8678]">Ticket printer · BX-01</p>
        </div>

        {/* status light */}
        <motion.span className="absolute block h-[9px] w-[9px] rounded-full" style={{ right: 98, top: 119 }}
          animate={phase === "printing"
            ? { backgroundColor: ["#ffb340", "#7a5310", "#ffb340"], boxShadow: ["0 0 8px #ffb340", "0 0 0 #ffb340", "0 0 8px #ffb340"] }
            : { backgroundColor: "#4fd27a", boxShadow: "0 0 7px rgb(79 210 122/.8)" }}
          transition={phase === "printing" ? { duration: 0.5, repeat: Infinity } : { duration: 0.3 }} />

        {/* PRINT button */}
        <button type="button" onClick={press} aria-label={phase === "printing" ? "Stop printing" : "Print the ticket again"}
          className="absolute grid h-[64px] w-[64px] cursor-pointer touch-manipulation place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          style={{ right: 22, top: 91, background: "conic-gradient(from 210deg,#cfd2d8,#f7f8fa,#9ea3ab,#eef0f3,#b9bdc4,#cfd2d8)", boxShadow: "0 1px 0 rgb(255 255 255/.9), 0 3px 6px rgb(60 40 30/.25)" }}>
          <span className="absolute inset-[4px] rounded-full" style={{ background: "radial-gradient(circle at 50% 45%,#2f2d29,#141311)", boxShadow: "inset 0 2px 3px rgb(0 0 0/.7)" }} />
          <span className="relative grid h-[46px] w-[46px] place-items-center rounded-full text-[9.5px] font-bold tracking-[0.16em] text-white transition-[transform,box-shadow,filter] duration-100"
            style={{
              background: "radial-gradient(circle at 38% 30%,#ffb08f 0%,#ff6a35 38%,#e2430f 75%,#a92c06 100%)",
              boxShadow: pressed ? "inset 0 3px 6px rgb(80 20 0/.55)" : "inset 0 -3px 5px rgb(80 20 0/.45), inset 0 2px 2px rgb(255 220 200/.7), 0 4px 6px rgb(0 0 0/.45)",
              transform: pressed ? "translateY(2px) scale(.96)" : "none",
              filter: pressed ? "brightness(.92)" : "none",
              textShadow: "0 1px 1px rgb(100 20 0/.6)",
            }}>PRINT</span>
        </button>
      </div>

      {/* serrated tear bar over the slot, above the paper */}
      <div className="pointer-events-none absolute z-20" style={{ left: INSET - 10, right: INSET - 10, bottom: BODY - SLOT + 5, height: 7, background: "linear-gradient(180deg,#f4f5f7,#a9adb5 60%,#7c8089)", WebkitMask: ZIGZAG_SMALL, mask: ZIGZAG_SMALL, filter: "drop-shadow(0 1px 1px rgb(0 0 0/.35))" }} />

      <p aria-live="polite" className="sr-only">{phase === "printing" ? "Printing your ticket" : phase === "done" ? "Your ticket is ready" : ""}</p>
    </div>
  );
}

/* ---------- sound: a tiny WebAudio synth, started on the first tap ---------- */

let audio: AudioContext | null = null;
const ac = () => (audio ??= new AudioContext());

function tone(freq: number, dur: number, o: { gain?: number; at?: number; to?: number } = {}) {
  const c = ac();
  const t = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.frequency.setValueAtTime(freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.15, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, freq: number, gain: number) {
  const c = ac();
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

const sfx = {
  unlock: () => { try { void ac().resume(); } catch {} },
  button: () => { try { noise(0.02, 1300, 0.5); tone(230, 0.05, { gain: 0.08, to: 160 }); } catch {} },
  /** the feed motor: a chopped sawtooth whine with a little paper hiss */
  feed: (dur: number) => {
    try {
      const c = ac();
      const t = c.currentTime;
      const out = c.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(0.11, t + 0.06);
      out.gain.setValueAtTime(0.11, t + Math.max(0.07, dur - 0.1));
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      out.connect(c.destination);
      const chop = c.createGain();
      chop.gain.value = 0.58;
      const lfo = c.createOscillator();
      lfo.type = "square";
      lfo.frequency.value = 34;
      const depth = c.createGain();
      depth.gain.value = 0.42;
      lfo.connect(depth).connect(chop.gain);
      chop.connect(out);
      const motor = c.createOscillator();
      motor.type = "sawtooth";
      motor.frequency.setValueAtTime(290, t);
      motor.frequency.linearRampToValueAtTime(320, t + dur);
      const body = c.createBiquadFilter();
      body.type = "bandpass";
      body.frequency.value = 1300;
      body.Q.value = 1.4;
      motor.connect(body).connect(chop);
      const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const hiss = c.createBufferSource();
      hiss.buffer = buf;
      const air = c.createBiquadFilter();
      air.type = "bandpass";
      air.frequency.value = 5200;
      air.Q.value = 0.8;
      const hg = c.createGain();
      hg.gain.value = 0.35;
      hiss.connect(air).connect(hg).connect(chop);
      for (const n of [lfo, motor, hiss]) { n.start(t); n.stop(t + dur + 0.05); }
      return () => {
        const now = c.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), now);
        out.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      };
    } catch { return () => {}; }
  },
  done: () => { try { tone(1568, 0.09, { gain: 0.06 }); tone(2093, 0.14, { at: 0.08, gain: 0.05 }); } catch {} },
};
