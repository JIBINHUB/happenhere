"use client";

import { useState } from "react";
import { Pill } from "./ui";

/** A button for something not open yet: says so when tapped instead of doing nothing. */
export function SoonButton({ children, ...props }: Omit<React.ComponentProps<typeof Pill>, "href" | "onClick">) {
  const [asked, setAsked] = useState(false);
  return (
    <Pill {...props} onClick={() => { setAsked(true); setTimeout(() => setAsked(false), 2500); }}>
      <span aria-live="polite">{asked ? "Opening soon" : children}</span>
    </Pill>
  );
}
