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

// GitHub returns `Owner/repo`, but a saved pin can arrive with different
// casing (or from an older save). Every comparison uses this key so a pinned
// project always renders as selected instead of silently disappearing.
const repoKey = (fullName: string) => fullName.trim().toLowerCase();

function uniquePinned(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = repoKey(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 4);
}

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
  const [authError, setAuthError] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const requestRef = useRef<AbortController | null>(null);

  // Signed-in users may browse any username, but can only save their own profile.
  const isOwnProfile = username.trim().toLowerCase() === initialUsername.trim().toLowerCase();
  const editable = canEdit && isOwnProfile;
  const { recommended, other } = partitionRepos(repos);
  // Badges must follow the scored shortlist, not the separate display sort.
  const scoreRank = new Map(selections.map((selection, index) => [selection.repo.toLowerCase(), index]));
  const scoredSuggestions = selections
    .map((selection) => repos.find((repo) => repoKey(repo.fullName) === repoKey(selection.repo)))
    .filter((repo): repo is GitHubRepo => Boolean(repo))
    .slice(0, 4);
  const suggestedRepos = scoredSuggestions.length ? scoredSuggestions : recommended.slice(0, 4);
  // Put the scored picks first, then every other original repo the user owns.
  const recommendedSorted = [...recommended].sort(
    (a, b) =>
      (scoreRank.get(repoKey(a.fullName)) ?? Number.MAX_SAFE_INTEGER) -
      (scoreRank.get(repoKey(b.fullName)) ?? Number.MAX_SAFE_INTEGER),
  );
  const ordered = [...recommendedSorted, ...other];
  const selectedKeys = new Set(selected.map(repoKey));
  // All original repos are visible immediately. Forks/archived stay folded
  // unless they are selected, so nobody has to guess that 38 more exist.
  const visibleRecommended = recommendedSorted;
  const visibleOther = showAllRepos
    ? other
    : other.filter((repo) => selectedKeys.has(repoKey(repo.fullName)));
  const visibleRepos = [...visibleRecommended, ...visibleOther];

  async function load() {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setStatus("");
    setSuggestions({});
    try {
      const response = await fetch(`/api/profile?username=${encodeURIComponent(username)}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const data = (await response.json()) as ApiResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Failed to load");
      if (controller.signal.aborted) return;
      // Map saved pins onto GitHub's canonical spelling so the checkbox,
      // story field and the "N of 4 selected" count all agree.
      const canonical = new Map(data.repos.map((repo) => [repoKey(repo.fullName), repo.fullName]));
      const savedNames = uniquePinned(data.pinned.map((item) => item.fullName))
        .map((name) => canonical.get(repoKey(name)) ?? name);
      const suggestedNames = uniquePinned(
        (data.selections?.selected ?? []).map((item) => canonical.get(repoKey(item.repo)) ?? item.repo),
      );
      // Returning curators keep their picks. If they saved fewer than four
      // (common when the old filter only offered two), top the selection up
      // with strong suggestions. First-time visitors get the scored top four.
      const initialSelection = savedNames.length
        ? uniquePinned([...savedNames, ...suggestedNames])
        : suggestedNames;
      const addedCount = initialSelection.filter(
        (name) => !savedNames.some((saved) => repoKey(saved) === repoKey(name)),
      ).length;
      setRepos(data.repos);
      setSelections(data.selections?.selected ?? []);
      setSelected(initialSelection);
      setStories((current) => {
        const next: Record<string, string> = {
          ...current,
          ...Object.fromEntries(data.pinned.map((item) => [repoKey(item.fullName), item.story])),
        };
        for (const name of initialSelection) {
          const key = repoKey(name);
          if (!next[key]) {
            const repo = data.repos.find((item) => repoKey(item.fullName) === key);
            if (repo?.description) next[key] = repo.description;
          }
        }
        return next;
      });
      setDemoUrls(Object.fromEntries(
        data.pinned
          .filter((item) => item.demoUrl)
          .map((item) => [repoKey(item.fullName), item.demoUrl as string]),
      ));
      setShowAllRepos(false);
      setStatus(
        data.repos.length
          ? savedNames.length
            ? addedCount > 0
              ? `Found ${data.repos.length} public projects. Kept your saved picks and added ${addedCount} suggestion${addedCount === 1 ? "" : "s"} to fill four — uncheck any you don't want, then save.`
              : `Found ${data.repos.length} public projects. Your saved picks are selected — adjust them and save.`
            : initialSelection.length
              ? `Found ${data.repos.length} public projects. We selected the strongest ${initialSelection.length} — uncheck any you don't want.`
              : `Found ${data.repos.length} public projects. Choose any project below.`
          : "No public projects found. Add one on GitHub, then press “Find my projects” again.",
      );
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

  // The page and the API can disagree if an old session cookie was left
  // behind. Surface that before the user writes four stories and only then
  // discovers the save would have returned 401.
  useEffect(() => {
    if (!canEdit) return;
    let cancelled = false;
    fetch("/api/me", { cache: "no-store", credentials: "same-origin" })
      .then((response) => {
        if (!cancelled && response.status === 401) {
          setAuthError(true);
          setStatus("Your saved session is no longer valid. Sign in again to save your profile.");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canEdit]);

  function toggle(fullName: string) {
    const key = repoKey(fullName);
    if (selectedKeys.has(key)) {
      setSelected(selected.filter((item) => repoKey(item) !== key));
      return;
    }
    if (selected.length >= 4) {
      setStatus("You can show up to four projects. Uncheck one to choose a different one.");
      return;
    }
    setSelected(uniquePinned([...selected, fullName]));
  }

  function quickFill() {
    const top = suggestedRepos;
    if (!top.length) return;
    setSelected(top.map((repo) => repo.fullName));
    setStories((current) => {
      const next = { ...current };
      for (const repo of top) {
        const key = repoKey(repo.fullName);
        if (!next[key]) next[key] = repo.description ?? "";
      }
      return next;
    });
    setStatus(`Selected ${top.length} projects to start. Uncheck any you don’t want, then add a line to each.`);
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
    setAuthError(false);
    setJustSaved(false);
    setStatus("");

    if (!editable) {
      setAuthError(true);
      setStatus("Sign in with GitHub to publish your profile.");
      return;
    }

    const chosen = uniquePinned(selected);
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          username,
          pinned: chosen.map((fullName) => ({
            fullName,
            story: (stories[repoKey(fullName)] ?? "").slice(0, STORY_LIMIT),
            demoUrl: demoUrls[repoKey(fullName)]?.trim() || null,
          })),
        }),
      });

      if (response.status === 401) {
        setAuthError(true);
        setStatus("Your GitHub session expired. Sign in again to save your profile.");
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        saved?: { pinned?: { fullName: string }[] };
      };
      if (!response.ok) throw new Error(data.error ?? "Could not save your profile. Please try again.");

      const savedPins = uniquePinned((data.saved?.pinned ?? []).map((item) => item.fullName));
      if (savedPins.length !== chosen.length) {
        throw new Error(`Only ${savedPins.length} of ${chosen.length} projects were saved. Please try again.`);
      }

      // Adopt the server's canonical names so the next save matches exactly.
      const canonical = new Map(repos.map((repo) => [repoKey(repo.fullName), repo.fullName]));
      setSelected(savedPins.map((name) => canonical.get(repoKey(name)) ?? name));
      setStories((current) => {
        const next: Record<string, string> = {};
        for (const name of savedPins) next[repoKey(name)] = current[repoKey(name)] ?? "";
        return next;
      });
      setDemoUrls((current) => {
        const next: Record<string, string> = {};
        for (const name of savedPins) {
          if (current[repoKey(name)]) next[repoKey(name)] = current[repoKey(name)];
        }
        return next;
      });
      setJustSaved(true);
      setStatus(`Saved. Your public profile now shows ${savedPins.length} project${savedPins.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-24">
      <div className="surface p-5">
        <span className="eyebrow">Your profile in three steps</span>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Find your work", "Load your public projects from GitHub."],
            ["02", "Pick up to four", "Choose the projects you want founders to see."],
            ["03", "Add a line, then save", "One honest sentence is enough. Nothing is public until you save."],
          ].map(([number, title, body]) => (
            <li key={number} className="border-t border-white/[0.14] pt-3">
              <span className="mono text-[12px] text-accent">{number}</span>
              <p className="mt-1 text-[15px] font-semibold">{title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="surface p-5">
        <div className="flex flex-wrap items-end gap-3">
          {!editable && (
            <label className="min-w-[220px] flex-1">
              <span className="label">GitHub username</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                aria-label="GitHub username"
                spellCheck={false}
                className="field mt-2"
              />
            </label>
          )}
          <button onClick={load} disabled={loading} className="btn btn-ghost pressable">
            {loading ? <Loader2 size={15} className="animate-spin" /> : "Find my projects"}
          </button>
          {editable && (
            <button onClick={quickFill} disabled={loading || repos.length === 0} className="btn btn-ghost pressable">
              Select the top 4 for me
            </button>
          )}
          <Link href={`/profile/${username}`} target="_blank" className="btn btn-ghost pressable">
            View profile <ExternalLink size={13} />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p aria-live="polite" className={`mono min-h-4 text-[14px] ${authError ? "text-accent" : "text-faint"}`}>{status}</p>
          {justSaved && (
            <Link href={`/profile/${username}`} target="_blank" className="inline-flex items-center gap-1 text-[14px] text-accent hover:underline">
              View public profile <ExternalLink size={12} />
            </Link>
          )}
        </div>
        {editable && <span className="mono shrink-0 text-[14px] text-accent">{selected.length} of 4 selected</span>}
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
          <p className="text-[16px] font-medium">No public projects found</p>
          <p className="mt-2 text-[16px] text-muted">Add a public project on GitHub, then press “Find my projects” again.</p>
        </div>
      )}

      {!loading && repos.length > 0 && (
        <section className="surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="eyebrow">A good place to start</span>
              <h2 className="mt-2 text-[18px] font-semibold">Start with these projects</h2>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
                Based on public GitHub details. You choose the final four; nothing is published until you save.
              </p>
            </div>
            {editable && suggestedRepos.length > 0 && (
              <button onClick={quickFill} className="btn btn-ghost pressable shrink-0">
                Use these {suggestedRepos.length}
              </button>
            )}
          </div>
          {suggestedRepos.length > 0 ? (
            <ol className="mt-5 space-y-2">
              {suggestedRepos.map((repo, i) => {
                const why = rankingReasons(repo).join(" · ");
                return (
                  <li key={repo.fullName} className="rounded-xl border border-white/[0.13] bg-white/[0.03] px-3.5 py-2.5 text-[15px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono w-6 shrink-0 font-semibold text-accent">0{i + 1}</span>
                      <span className="font-medium">{repo.name}</span>
                      <span className="mono ml-auto rounded-full border border-white/[0.15] px-2 py-0.5 text-[11px] text-faint">
                        Suggested
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] leading-relaxed text-muted">{why}.</p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-white/[0.15] p-5 text-[14px] text-faint">
              We couldn’t find obvious standouts. You can still choose any project below.
            </p>
          )}
          <p className="mt-4 text-[14px] text-faint">
            Every original repository is listed below. Tick any four — your choice, not ours.
          </p>
        </section>
      )}

      <div className="space-y-3">
        {visibleRepos.map((repo, i) => {
          const key = repoKey(repo.fullName);
          const isSelected = selectedKeys.has(key);
          const story = stories[key] ?? "";
          const rank = scoreRank.get(repo.fullName.toLowerCase());
          const isPick = rank !== undefined && rank < 4;
          return (
            <Fragment key={repo.fullName}>
              {i === visibleRecommended.length && visibleOther.length > 0 && (
                <div className="pt-8">
                  <h3 className="text-[15px] font-semibold tracking-tight">More of your repositories</h3>
                  <p className="mt-1 text-[15px] text-muted">
                    Forks and repositories with less public activity live here. You can still choose them manually if they genuinely represent your work.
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
                    aria-label={`Show ${repo.name} on my profile`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="mono truncate text-[16px] font-medium">
                        {repo.fullName}
                        {isPick && (
                          <span className="mono ml-2 rounded-full border border-accent/35 px-2 py-0.5 text-[12px] text-accent">
                            Suggested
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
                            onChange={(event) => setStories((current) => ({ ...current, [key]: event.target.value.slice(0, STORY_LIMIT) }))}
                            placeholder="One line: what did you ship, and why does it matter?"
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
                            value={demoUrls[key] ?? ""}
                            onChange={(event) => setDemoUrls((current) => ({ ...current, [key]: event.target.value }))}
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
                            {suggesting === repo.fullName ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Help me write this line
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

      {other.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAllRepos((current) => !current)}
          className="pressable flex min-h-11 w-full items-center justify-center gap-2 border-y border-white/[0.1] py-3 text-[14px] text-muted transition-colors hover:text-text"
          aria-expanded={showAllRepos}
        >
          {showAllRepos ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          {showAllRepos
            ? "Show fewer repositories"
            : `Show all ${ordered.length} repositories (${other.length} more)`}
        </button>
      )}

      {editable && (
        <div className="sticky bottom-4 z-30">
          <div className="slide-up flex items-center justify-between gap-3 rounded-full border border-white/[0.12] bg-black/80 px-4 py-2.5 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
            <span className="mono text-[14px] text-muted">{selected.length} of 4 selected</span>
            {authError ? (
              <a href="/api/auth/github" className="btn btn-primary pressable">
                Sign in again <ExternalLink size={14} />
              </a>
            ) : (
              <button onClick={save} disabled={saving || loading || selected.length === 0} className="btn btn-primary pressable">
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? "Saving…" : justSaved ? "Saved ✓" : "Save my profile"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
