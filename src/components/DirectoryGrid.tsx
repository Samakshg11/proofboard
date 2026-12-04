"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { trackPointer } from "@/components/Spotlight";

type Entry = {
  username: string;
  featured: { name: string; story: string } | null;
  projectCount: number;
};

export function DirectoryGrid({ entries }: { entries: Entry[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) =>
      entry.username.toLowerCase().includes(q) ||
      entry.featured?.name.toLowerCase().includes(q) ||
      entry.featured?.story.toLowerCase().includes(q)
    );
  }, [entries, query]);

  return (
    <>
      <div className="mx-auto mt-10 flex max-w-md items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.07] px-4 py-2.5 transition-colors focus-within:border-accent/60 focus-within:bg-white/[0.15]">
        <Search size={15} className="shrink-0 text-faint" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search builders or projects"
          aria-label="Search builders or projects"
          className="min-h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
        />
      </div>

      <p className="mono mt-4 text-center text-[13px] text-faint">
        {filtered.length} of {entries.length} profiles
      </p>

      {filtered.length ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {filtered.map((entry, index) => (
            <Link
              key={entry.username}
              href={`/profile/${entry.username}`}
              onPointerMove={trackPointer}
              style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
              className="surface surface-hover spotlight fade-up pressable group flex flex-col p-5 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.15] text-[15px] font-semibold text-text/85">
                    {entry.username.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="mono text-[15px] font-medium text-text">@{entry.username}</span>
                </div>
                <ArrowUpRight size={15} className="text-faint transition-colors group-hover:text-text" />
              </div>

              {entry.featured ? (
                <>
                  <p className="mt-4 text-[15px] font-medium">{entry.featured.name}</p>
                  <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-muted">
                    {entry.featured.story || "No story added yet."}
                  </p>
                </>
              ) : (
                <p className="mt-4 text-[14px] text-faint">Profile not curated yet.</p>
              )}

              <div className="mono mt-auto flex items-center gap-2 pt-5 text-[12px] text-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {entry.projectCount} curated {entry.projectCount === 1 ? "project" : "projects"}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-[20px] border border-dashed border-white/[0.15] p-10 text-center text-[15px] text-faint">
          No builders match “{query}”.
        </p>
      )}
    </>
  );
}
