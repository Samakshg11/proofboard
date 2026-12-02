"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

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
      <div className="mt-8 flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3">
        <Search size={16} className="text-muted" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search builders or projects"
          aria-label="Search builders or projects"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </div>

      <p className="mono mt-3 text-[11px] text-muted">Showing {filtered.length} of {entries.length} profiles</p>

      {filtered.length ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {filtered.map((entry) => (
            <Link
              key={entry.username}
              href={`/profile/${entry.username}`}
              className="group flex flex-col rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-accent/60"
            >
              <div className="flex items-center justify-between">
                <span className="mono text-sm font-medium">@{entry.username}</span>
                <ArrowUpRight size={16} className="text-muted group-hover:text-accent" />
              </div>
              {entry.featured ? (
                <>
                  <p className="mt-4 text-sm font-medium text-text">{entry.featured.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{entry.featured.story || "No story added yet."}</p>
                </>
              ) : (
                <p className="mt-4 text-xs text-muted">Profile not curated yet.</p>
              )}
              <div className="mono mt-auto flex items-center gap-2 pt-4 text-[10px] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {entry.projectCount} curated {entry.projectCount === 1 ? "project" : "projects"} · GitHub-sourced
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mono mt-4 rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">
          No builders match “{query}”.
        </p>
      )}
    </>
  );
}
