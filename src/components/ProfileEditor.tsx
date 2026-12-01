"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Save, ExternalLink } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import type { PinnedProject } from "@/lib/store";

type ApiResponse = {
  username: string;
  name: string;
  repos: GitHubRepo[];
  mergedPrs: number;
  pinned: PinnedProject[];
};

export function ProfileEditor({ initialUsername }: { initialUsername: string }) {
  const [username, setUsername] = useState(initialUsername);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [stories, setStories] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setStatus("");
    try {
      const response = await fetch(`/api/profile?username=${encodeURIComponent(username)}`);
      const data = (await response.json()) as ApiResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Failed to load");
      setRepos(data.repos);
      setSelected(data.pinned.map((item) => item.fullName));
      setStories(Object.fromEntries(data.pinned.map((item) => [item.fullName, item.story])));
      setStatus(`Loaded ${data.repos.length} repositories.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load");
      setRepos([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggle(fullName: string) {
    setSelected((current) => {
      if (current.includes(fullName)) return current.filter((item) => item !== fullName);
      if (current.length >= 4) {
        setStatus("Pick at most 4 projects — focus beats volume.");
        return current;
      }
      return [...current, fullName];
    });
  }

  async function save() {
    setLoading(true);
    setStatus("");
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          pinned: selected.map((fullName) => ({ fullName, story: stories[fullName] ?? "" })),
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Failed to save");
      setStatus("Saved. Your public profile now shows these projects.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-panel p-5">
        <label className="flex-1">
          <span className="mono block text-[10px] uppercase tracking-wider text-muted">GitHub username</span>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="mt-2 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </label>
        <button onClick={load} disabled={loading} className="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent disabled:opacity-50">
          {loading ? <Loader2 size={16} className="animate-spin" /> : "Load repos"}
        </button>
        <Link href={`/profile/${username}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-accent hover:underline">
          View profile <ExternalLink size={13} />
        </Link>
      </div>

      {status && <p className="mono text-xs text-muted">{status}</p>}

      <div className="space-y-3">
        {repos.map((repo) => {
          const isSelected = selected.includes(repo.fullName);
          return (
            <div key={repo.fullName} className={`rounded-2xl border p-5 transition-colors ${isSelected ? "border-accent/60 bg-panel" : "border-line bg-panel/60"}`}>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggle(repo.fullName)}
                  className="mt-1 accent-[#a3e635]"
                  aria-label={`Pin ${repo.name}`}
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="mono text-sm font-medium">{repo.fullName}</h3>
                    <span className="mono text-[10px] text-muted">★ {repo.stars} · {repo.language ?? "mixed"}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{repo.description ?? "No description on GitHub."}</p>
                  {isSelected && (
                    <textarea
                      value={stories[repo.fullName] ?? ""}
                      onChange={(event) => setStories((current) => ({ ...current, [repo.fullName]: event.target.value }))}
                      placeholder="One line: what problem did this solve, and what did you ship?"
                      rows={2}
                      className="mt-3 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={save}
        disabled={loading || repos.length === 0}
        className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-ink disabled:opacity-50"
      >
        <Save size={16} /> Save proof profile
      </button>
    </div>
  );
}
