"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { CountUp } from "@/components/CountUp";

export function Analytics({ username }: { username: string }) {
  const [views, setViews] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setViews(null);
    setFailed(false);
    fetch(`/api/views?username=${encodeURIComponent(username)}`)
      .then((response) => {
        if (!response.ok) throw new Error("Failed");
        return response.json();
      })
      .then((data: { count?: number }) => setViews(data.count ?? 0))
      .catch(() => setFailed(true));
  }, [username]);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight">Profile views</h2>
          <p className="mt-1 text-[16px] text-muted">How many times your proof link was opened.</p>
        </div>
        <span className="label">Signal</span>
      </div>

      <div className="surface mt-5 flex items-center gap-4 p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/[0.15] bg-white/[0.13] text-muted">
          <Eye size={16} />
        </span>
        <div>
          <div className="mono text-2xl font-semibold tabular-nums">
            {failed ? "—" : views === null ? "…" : <CountUp value={views} />}
          </div>
          <div className="label mt-1">total opens</div>
        </div>
      </div>

      {failed && (
        <p className="mt-3 text-[14px] text-amber-300/90">Could not load view counts right now.</p>
      )}
    </section>
  );
}
