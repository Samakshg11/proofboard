import type { Metadata } from "next";
import Image from "next/image";
import { Github, MapPin, ExternalLink, ArrowUpRight } from "lucide-react";
import { findReadmeDemoLink } from "@/lib/demo-link";
import { fetchGitHubProfile, type GitHubProfileData } from "@/lib/github";
import { getSavedProfile, recordView } from "@/lib/store";
import { ProjectCard } from "@/components/ProjectCard";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { computeStats, selectRepos, toProject } from "@/lib/transform";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const title = `@${username} — proof of work`;
  const description = "Live apps, real commits and merged PRs — proof, not claims.";
  const image = `/api/og?username=${encodeURIComponent(username)}`;
  return {
    title: `@${username} — ProofBoard`,
    description,
    openGraph: { title, description, type: "profile", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;

  let github: GitHubProfileData | null = null;
  let loadError: string | null = null;
  try {
    github = await fetchGitHubProfile(username);
  } catch (error) {
    loadError = error instanceof Error ? error.message : "GitHub is unavailable right now.";
  }

  if (!github) {
    const rateLimited = /rate limit|403|429/i.test(loadError ?? "");
    return (
      <main className="relative min-h-screen">
        <div className="grid-bg absolute inset-0 opacity-30" />
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="text-3xl font-semibold">We couldn&apos;t load @{username}</h1>
          <p className="mt-3 text-sm text-muted">
            {rateLimited
              ? "GitHub is rate-limiting requests right now. Please try this link again in a few minutes."
              : "That GitHub account may not exist or may be private right now. Double-check the username and try again."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <a href={`/profile/${username}`} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink">Try again</a>
            <a href="/profile/samakshg11" className="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent">See a live example</a>
          </div>
        </div>
      </main>
    );
  }

  const saved = await getSavedProfile(username).catch(() => null);
  const storyByRepo = new Map(saved?.pinned.map((item) => [item.fullName, item.story]) ?? []);
  const demoByRepo = new Map(
    (saved?.pinned ?? []).filter((item) => item.demoUrl).map((item) => [item.fullName.toLowerCase(), item.demoUrl as string]),
  );
  const chosenRepos = selectRepos(github.repos, saved?.pinned ?? []);
  const projects = await Promise.all(chosenRepos.map(async (repo, index) => {
    // Priority: link chosen in the editor, then GitHub's homepage, then a
    // live link advertised in the README. A failed lookup never blocks SSR.
    const demoUrl = demoByRepo.get(repo.fullName.toLowerCase())
      || repo.homepage
      || await findReadmeDemoLink(repo.fullName).catch(() => null);
    return toProject(repo, storyByRepo.get(repo.fullName), index, demoUrl);
  }));
  const stats = computeStats(github, projects);

  await recordView(github.login, null).catch(() => null);

  return (
    <main className="relative min-h-screen">
      <div className="grid-bg absolute inset-0 opacity-30" />

      <div className="relative mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <Image src={github.avatarUrl} alt={github.name} width={80} height={80} className="rounded-2xl border border-line" />
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">{github.name}</h1>
              <p className="mono mt-1 text-xs text-accent">@{github.login}</p>
              {github.bio && <p className="mt-2 max-w-xl text-sm text-muted">{github.bio}</p>}
              {github.location && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><MapPin size={12} /> {github.location}</p>}
            </div>
          </div>
          <CopyLinkButton path={`/profile/${github.login}`} />
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-4">
          {[
            ["active days", stats.activeDays],
            ["merged PRs", stats.mergedPrs],
            ["live demos", stats.liveDemos],
            ["repos", stats.repos],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-line bg-panel p-4">
              <div className="mono text-2xl font-semibold">{value}</div>
              <div className="mono mt-1 text-[10px] uppercase tracking-wider text-muted">{label}</div>
            </div>
          ))}
        </div>

        <div className="mono mt-3 flex items-center gap-2 text-[11px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {github.source === "live" ? "Activity pulled from GitHub" : "Offline snapshot"} · {new Date(github.fetchedAt).toLocaleString()}
        </div>

        <section className="mt-14">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Shipped work</h2>
              <p className="mt-1 text-sm text-muted">Curated projects with live demos, not just repositories.</p>
            </div>
            <a href={`https://github.com/${github.login}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent">
              <Github size={13} /> GitHub <ExternalLink size={11} />
            </a>
          </div>
          {projects.length ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {projects.map((project) => <ProjectCard key={project.repoUrl} project={project} />)}
            </div>
          ) : (
            <p className="mono mt-6 rounded-xl border border-dashed border-line p-6 text-center text-xs text-muted">
              No public projects to show yet. Forks are excluded — add a public repo or pin one from the editor.
            </p>
          )}
        </section>

        <section className="mt-14 rounded-2xl border border-line bg-panel p-6">
          <h2 className="text-lg font-semibold">Consistency</h2>
          <p className="mt-1 text-sm text-muted">
            GitHub contributions, last 12 months — commits, pull requests and reviews. Hover a day for the exact count.
          </p>
          <div className="mt-5"><ActivityHeatmap days={github.heatmap} counts={github.heatmapCounts} /></div>
        </section>

        <footer className="mono mt-12 flex items-center justify-between border-t border-line pt-6 text-[11px] text-muted">
          <span>ProofBoard · proof, not claims</span>
          <a href="/dashboard" className="inline-flex items-center gap-1 hover:text-accent">Build your own <ArrowUpRight size={11} /></a>
        </footer>
      </div>
    </main>
  );
}
