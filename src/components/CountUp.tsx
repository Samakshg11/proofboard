"use client";

import { useEffect, useState } from "react";

const EASE_OUT = (t: number) => 1 - Math.pow(1 - t, 3);

/** Counts a stat up on mount; static strings (e.g. "—") render untouched. */
export function CountUp({
  value,
  duration = 900,
  className,
}: {
  value: number | string;
  duration?: number;
  className?: string;
}) {
  const numeric = typeof value === "number" ? value : Number(value);
  const animatable = Number.isFinite(numeric);
  // Server-render the real value so a shared link is correct before hydration;
  // the count-up takes over as soon as the client mounts.
  const [display, setDisplay] = useState<number | string>(animatable ? numeric : value);

  useEffect(() => {
    if (!animatable) {
      setDisplay(value);
      return;
    }

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setDisplay(numeric);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(numeric * EASE_OUT(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animatable, numeric, duration, value]);

  return <span className={className}>{display}</span>;
}
