"use client";

import { useEffect, useState } from "react";

export function Analytics({ username }: { username: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/views?username=${encodeURIComponent(username)}`)
      .then((response) => response.json())
      .then((data: { count?: number }) => setViews(data.count ?? 0))
      .catch(() => setViews(0));
  }, [username]);

  return (
    <section className="rounded-2xl border border-line bg-panel p-6">
      <h2 className="text-lg font-semibold">Profile views</h2>
      <p className="mt-1 text-sm text-muted">How many times your proof link was opened.</p>
      <div className="mono mt-4 text-3xl font-semibold text-accent">{views ?? "—"}</div>
    </section>
  );
}
