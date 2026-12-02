"use client";

import { useEffect, useState } from "react";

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
    <section className="rounded-2xl border border-line bg-panel p-6">
      <h2 className="text-lg font-semibold">Profile views</h2>
      <p className="mt-1 text-sm text-muted">How many times your proof link was opened. Counts update when the page loads.</p>
      <div className="mono mt-4 text-3xl font-semibold text-accent">{failed ? "—" : views ?? "…"}</div>
      {failed && <p className="mono mt-2 text-[11px] text-amber-300">Could not load view counts right now.</p>}
    </section>
  );
}
