"use client";

import { withTransition } from "@/components/page-transitions";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PHOTOS } from "@/lib/data";
import { Photo, Pill } from "@/components/ui";

const SLIDES = [
  { photo: PHOTOS.friends, emoji: "🎊", title: ["Create and", "Host Events Easily"], body: "Turn your ideas into reality. Create events, sell tickets, and manage everything in one place." },
  { photo: PHOTOS.crowdLights, emoji: "🎟️", title: ["Find what's on", "Tonight, Near You"], body: "Concerts, comedy, club nights and community events across the UK, with the full price up front." },
  { photo: PHOTOS.band, emoji: "🔥", title: ["Can't find it?", "Make It Happen"], body: "Request the event you want, rally your people and let verified organisers make you an offer." },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const router = useRouter();
  const s = SLIDES[i];
  const next = () => (i < SLIDES.length - 1 ? setI(i + 1) : withTransition(() => router.push("/discover")));

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[520px] flex-col overflow-hidden bg-black">
      <AnimatePresence mode="popLayout">
        <motion.div key={s.photo} className="absolute inset-x-0 top-0 h-[64%]" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          <Photo id={s.photo} alt="" w={1000} priority className="h-full w-full" />
          <div className="absolute inset-0 bg-black/35" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 flex items-center gap-4 px-5 pt-5">
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={SLIDES.length} aria-valuenow={i + 1} aria-label="Onboarding progress">
          {SLIDES.map((_, k) => (
            <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              <motion.span className="brand-line block h-full" initial={false} animate={{ width: k <= i ? "100%" : "0%" }} transition={{ duration: 0.6 }} />
            </span>
          ))}
        </div>
        <button onClick={() => withTransition(() => router.push("/discover"))} className="text-[15px] font-medium text-white">Skip</button>
      </div>

      <div className="relative z-10 mt-auto px-6 pb-10">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <h1 className="font-display text-[30px] leading-[1.02]">
              <span aria-hidden>{s.emoji} </span>
              {s.title[0]}
              <br />
              {s.title[1]}
            </h1>
            <p className="ml-auto mt-8 max-w-[260px] text-[15px] leading-relaxed text-white/60">{s.body}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-12 flex justify-center">
          <Pill onClick={next} glow size="lg" className="min-w-[160px]">
            {i < SLIDES.length - 1 ? "Next" : "Get started"}
          </Pill>
        </div>
      </div>
    </div>
  );
}
