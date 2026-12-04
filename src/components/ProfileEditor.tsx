"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Save, ExternalLink, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import type { PinnedProject } from "@/lib/store";
import type { RepoScore } from "@/lib/transform";
import { partitionRepos, rankingReasons } from "@/lib/transform";

type ApiResponse = {
  username: string;
  name: string;
  repos: GitHubRepo[];
  mergedPrs: number;
  pinned: PinnedProject[];
  selections?: { username: string; generated_at: string; selected: RepoScore[]; rejected: { repo: string; reason: string }[]; warnings: string[] };
  llmRefined?: boolean;
};

const STORY_LIMIT = 280;

// Readable names for the internal category slugs, so the UI never shows raw keys.
const CATEGORY_LABEL: Record<string, string> = {
  fullstack: "Full-stack",
  "backend/api": "Backend & API",
  frontend: "Frontend",
  "data/ml": "Data & ML",
  "systems/devops": "Systems & DevOps",
  mobile: "Mobile",
  other: "General",
};

export function ProfileEditor({ initialUsername, canEdit }: { initialUsername: string; canEdit: boolean }) {
  const [username, setUsername] = useState(initialUsername);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [stories, setStories] = useState<Record<string, string>>({});
  const [demoUrls, setDemoUrls] = useState<Record<string, string>>({});
  const [suggestions, setSuggestions] = useState<Record<string, string[]>>({});
  const [selections, setSelections] = useState<RepoScore[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggesting, setSuggesting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const requestRef = useRef<AbortController | null>(null);

  // Signed-in users may browse any username, but can only save their own profile.
  const isOwnProfile = username.trim().toLowerCase() === initialUsername.trim().toLowerCase();
  const editable = canEdit && isOwnProfile;
  const { recommended, other } = partitionRepos(repos);
  const ordered = [...recommended, ...other];
  const visibleRecommended = showAllRepos
    ? recommended
    : recommended.filter((repo, index) => index < 8 || selected.includes(repo.fullName));
  const visibleOther = showAllRepos ? other : other.filter((repo) => selected.includes(repo.fullName));
  const visibleRepos = [...visibleRecommended, ...visibleOther];
  const hiddenRepoCount = ordered.length - visibleRepos.length;
  // Badges must follow the scored shortlist, not the separate display sort.
  const scoreRank = new Map(selections.map((selection, index) => [selection.repo.toLowerCase(), index]));

  async function load() {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setStatus("");
    setSuggestions({});
    try {
      const response = await fetch(`/api/profile?username=${encodeURIComponent(username)}`, { signal: controller.signal });
      const data = (await response.json()) as ApiResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Failed to load");
      if (controller.signal.aborted) return;
      setRepos(data.repos);
      setSelections(data.selections?.selected ?? []);
      setSelected(data.pinned.map((item) => item.fullName));
      setStories(Object.fromEntries(data.pinned.map((item) => [item.fullName, item.story])));
      setDemoUrls(Object.fromEntries(data.pinned.filter((item) => item.demoUrl).map((item) => [item.fullName, item.demoUrl as string])));
      setShowAllRepos(false);
      setStatus(data.repos.length
        ? `Found ${data.repos.length} repositories. Start with the focused shortlist below.${data.llmRefined ? " Shortlist refined by AI." : ""}`
        : "No public repos found. Add a public project on GitHub, then press “Load repos” again.");
    } catch (error) {
      if (controller.signal.aborted) return;
      setStatus(error instanceof Error ? error.message : "Failed to load");
      setRepos([]);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setLoadedOnce(true);
      }
    }
  }

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggle(fullName: string) {
    if (selected.includes(fullName)) {
      setSelected(selected.filter((item) => item !== fullName));
      return;
    }
    if (selected.length >= 4) {
      setStatus("Pick at most 4 projects — focus beats volume.");
      return;
    }
    setSelected([...selected, fullName]);
  }

  function quickFill() {
    const top = selections.length
      ? selections
          .map((selection) => repos.find((repo) => repo.fullName === selection.repo))
          .filter((repo): repo is GitHubRepo => Boolean(repo))
      : recommended.slice(0, 4);
    if (!top.length) return;
    setSelected(top.map((repo) => repo.fullName));
    setStories((current) => {
      const next = { ...current };
      for (const repo of top) {
        if (!next[repo.fullName]) next[repo.fullName] = repo.description ?? "";
      }
      return next;
    });
    setStatus(`Selected the top ${top.length} ranked repos. Edit their stories before saving.`);
  }

  async function suggest(repo: GitHubRepo) {
    setSuggesting(repo.fullName);
    try {
      const response = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: repo.name, description: repo.description, language: repo.language }),
      });
      const data = (await response.json()) as { suggestions?: string[]; live?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not suggest");
      setSuggestions((current) => ({ ...current, [repo.fullName]: data.suggestions ?? [] }));
      setStatus(data.live
        ? "AI-generated lines — review and edit before saving so every claim is yours."
        : "Live AI is busy right now, so these are starter lines. Edit them to fit your work.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not suggest");
    } finally {
      setSuggesting(null);
    }
  }

  async function save() {
    setSaving(true);
    setStatus("");
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          pinned: selected.map((fullName) => ({
            fullName,
            story: (stories[fullName] ?? "").slice(0, STORY_LIMIT),
            demoUrl: demoUrls[fullName]?.trim() || null,
          })),
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Failed to save");
      setStatus("Saved. Your public profile now shows these projects.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-4">
      {!canEdit && (
        <div className="rounded-[20px] border border-white/[0.15] bg-white/[0.07] p-4 text-[16px] text-muted">
          You are browsing in read-only mode.{" "}
          <Link href="/api/auth/github" className="text-accent hover:underline">Sign in with GitHub</Link> to edit your own profile.
          {" "}For this demo:{" "}
          <Link href={`/api/demo-login?username=${username}`} className="text-accent hover:underline">open the editor in demo mode</Link>.
        </div>
      )}
      {editable && (
        <div className="mono flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.07] px-4 py-2 text-[14px] text-accent-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Editing as <span className="font-semibold">@{username}</span> — only this profile can be saved.
        </div>
      )}
      {canEdit && !isOwnProfile && (
        <div className="mono rounded-[20px] border border-amber-400/20 bg-amber-400/[0.05] px-4 py-2.5 text-[14px] text-amber-200/90">
          Browsing <span className="font-semibold">@{username}</span> in read-only mode. Change the username back to
          <button onClick={() => setUsername(initialUsername)} className="ml-1 underline">@{initialUsername}</button> to edit yours.
        </div>
      )}

      <div className="surface p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[220px] flex-1">
            <span className="label">GitHub username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              aria-label="GitHub username"
              className="field mt-2"
            />
          </label>
          <button onClick={load} disabled={loading} aria-label="Load repositories" className="btn btn-ghost pressable">
            {loading ? <Loader2 size={15} className="animate-spin" /> : "Load repos"}
          </button>
          {editable && (
            <button onClick={quickFill} disabled={loading || repos.length === 0} className="btn btn-ghost pressable">
              Pin top 4 ranked
            </button>
          )}
          <Link href={`/profile/${username}`} target="_blank" className="btn btn-ghost pressable">
            View profile <ExternalLink size={13} />
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="mono min-h-4 text-[14px] text-faint">{status}</p>
        {editable && <span className="mono shrink-0 text-[14px] text-accent">{selected.length}/4 pinned</span>}
      </div>

      {loading && (
        <div className="space-y-3" aria-label="Loading repositories">
          {[0, 1, 2].map((i) => (
            <div key={i} className="surface p-5">
              <div className="skeleton h-3 w-2/5" />
              <div className="skeleton mt-3 h-2 w-4/5 opacity-70" />
            </div>
          ))}
        </div>
      )}

      {!loading && loadedOnce && repos.length === 0 && (
        <div className="rounded-[20px] border border-dashed border-white/[0.15] p-10 text-center">
          <p className="text-[16px] font-medium">No public repositories to show</p>
          <p className="mt-2 text-[16px] text-muted">Add a public project on GitHub, then press “Load repos” again.</p>
        </div>
      )}

      {!loading && repos.length > 0 && (
        <section className="surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-accent">Recommended projects</h2>
                <span className="label">Shortlist</span>
              </div>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
                Only repos that look like shipped work are recommended here — they need a description, topics, or stars.
                Tutorials, clones and un-described repos are listed under “Other repositories” below. Commits show activity, not quality.
                The projects you pin are what founders actually see.
              </p>
            </div>
            {editable && selections.length > 0 && (
              <button onClick={quickFill} disabled={loading} className="btn btn-primary shrink-0">
                Pin top {Math.min(selections.length, 4)}
              </button>
            )}
          </div>
          {selections.length > 0 ? (
            <ol className="mt-4 space-y-2">
              {selections.slice(0, 4).map((selection, i) => {
                const repo = repos.find((item) => item.fullName === selection.repo);
                if (!repo) return null;
                const why = selection.llmSummary ?? rankingReasons(repo).join(" · ");
                const evidence = selection.evidence.slice(0, 3);
                return (
                  <li key={selection.repo} className="rounded-xl border border-white/[0.13] bg-white/[0.03] px-3.5 py-2.5 text-[15px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono w-6 shrink-0 font-semibold text-accent">#{i + 1}</span>
                      <span className="mono font-medium">{repo.name}</span>
                      <span className="mono rounded-full border border-white/[0.15] px-2 py-0.5 text-[12px] text-faint">
                        {CATEGORY_LABEL[selection.category] ?? selection.category}
                      </span>
                      <span className="mono ml-auto text-[12px] text-faint">
                        signal <span className="font-semibold text-accent">{selection.score}/100</span>
                      </span>
                    </div>
                    <p className="mt-1.5 text-muted">{why}.</p>
                    {evidence.length > 0 && (
                      <p className="mono mt-1 text-[13px] text-faint">Why it ranks: {evidence.join(" · ")}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mono mt-4 rounded-xl border border-dashed border-white/[0.15] p-5 text-[14px] text-faint">
              No repos look like shipped work yet. Add a description or topics on GitHub, or pin any repo manually below.
            </p>
          )}
          <p className="mt-4 text-[14px] text-faint">
            These are suggestions, not saved picks — tick a repo below and press Save profile to publish it.
          </p>
        </section>
      )}

      <div className="space-y-3">
        {visibleRepos.map((repo, i) => {
          const isSelected = selected.includes(repo.fullName);
          const story = stories[repo.fullName] ?? "";
          const rank = scoreRank.get(repo.fullName.toLowerCase());
          const isPick = rank !== undefined && rank < 4;
          return (
            <Fragment key={repo.fullName}>
              {i === visibleRecommended.length && visibleOther.length > 0 && (
                <div className="pt-8">
                  <h3 className="text-[15px] font-semibold tracking-tight">Other repositories</h3>
                  <p className="mt-1 text-[15px] text-muted">
                    No description, topics or stars — likely learning exercises or clones. Pin them anyway if they are your best work.
                  </p>
                </div>
              )}
              <div className={isSelected ? "surface border-white/25 p-5" : "surface bg-white/[0.01] p-5"}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(repo.fullName)}
                    disabled={!editable}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#2997ff]"
                    aria-label={`Pin ${repo.name}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="mono truncate text-[16px] font-medium">
                        {repo.fullName}
                        {isPick && (
                          <span className="mono ml-2 rounded-full border border-accent/35 px-2 py-0.5 text-[12px] text-accent">
                            TOP PICK #{rank! + 1}
                          </span>
                        )}
                      </h3>
                      <span className="mono shrink-0 text-[13px] text-faint">
                        ★ {repo.stars} · {repo.commits ?? 0} commits/yr · {repo.language ?? "mixed"}
                      </span>
                    </div>
                    <p className="mt-1 text-[15px] text-muted">{repo.description ?? "No description on GitHub."}</p>

                    {isSelected && (
                      <div className="mt-3 space-y-2">
                        <div className="relative">
                          <textarea
                            value={story}
                            onChange={(event) => setStories((current) => ({ ...current, [repo.fullName]: event.target.value.slice(0, STORY_LIMIT) }))}
                            placeholder="One line: what problem did this solve, and what did you ship?"
                            rows={2}
                            maxLength={STORY_LIMIT}
                            disabled={!editable}
                            aria-label={`Story for ${repo.name}`}
                            className="field resize-none pr-14"
                          />
                          <span className="mono absolute bottom-2.5 right-2.5 text-[13px] text-faint">
                            {story.length}/{STORY_LIMIT}
                          </span>
                        </div>
                        <label className="block">
                          <span className="label">Live demo URL (optional)</span>
                          <input
                            value={demoUrls[repo.fullName] ?? ""}
                            onChange={(event) => setDemoUrls((current) => ({ ...current, [repo.fullName]: event.target.value }))}
                            placeholder="https://your-demo.vercel.app"
                            disabled={!editable}
                            aria-label={`Live demo URL for ${repo.name}`}
                            className="field mt-1.5"
                          />
                        </label>
                        {editable && (
                          <button
                            onClick={() => suggest(repo)}
                            disabled={suggesting === repo.fullName}
                            className="pressable -my-2 inline-flex min-h-11 items-center gap-1.5 py-2 text-[15px] text-accent hover:opacity-80 disabled:opacity-50"
                          >
                            {suggesting === repo.fullName ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Suggest lines
                          </button>
                        )}
                        {suggestions[repo.fullName]?.map((line, index) => (
                          <button
                            key={index}
                            onClick={() => setStories((current) => ({ ...current, [repo.fullName]: line.slice(0, STORY_LIMIT) }))}
                            className="pressable block min-h-11 w-full rounded-xl border border-white/[0.13] bg-white/[0.03] px-3 py-2 text-left text-[15px] text-muted hover:border-white/20 hover:text-text"
                          >
                            {line}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>

      {(showAllRepos || hiddenRepoCount > 0) && ordered.length > 8 && (
        <button
          type="button"
          onClick={() => setShowAllRepos((current) => !current)}
          className="pressable flex min-h-11 w-full items-center justify-center gap-2 border-y border-white/[0.1] py-3 text-[14px] text-muted transition-colors hover:text-text"
          aria-expanded={showAllRepos}
        >
          {showAllRepos ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          {showAllRepos ? "Hide extra repositories" : `Show ${hiddenRepoCount} more repositories`}
        </button>
      )}

      {editable && (
        <div className="sticky bottom-4 z-30">
          <div className="slide-up flex items-center justify-between gap-3 rounded-full border border-white/[0.12] bg-black/80 px-4 py-2.5 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
            <span className="mono text-[14px] text-muted">{selected.length}/4 pinned</span>
            <button onClick={save} disabled={saving || loading || selected.length === 0} className="btn btn-primary pressable">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
