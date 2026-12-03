"use client";

import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Feeds the pointer position into the CSS vars the `.spotlight` glow reads. */
export function trackPointer(event: MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("spotlight", className)} onPointerMove={trackPointer}>
      {children}
    </div>
  );
}
