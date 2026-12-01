import type { Metadata } from "next";
import Image from "next/image";
import { Github, MapPin, ExternalLink, ArrowUpRight } from "lucide-react";
import { fetchGitHubProfile, type GitHubProfileData, type GitHubRepo } from "@/lib/github";
import { getSavedProfile } from "@/lib/store";
import { ProjectCard } from "@/components/ProjectCard";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { mockProfile, accents, icons, type Project } from "@/lib/mock-data";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username} — ProofBoard`,
    description: "Live apps, real commits and merged PRs — proof, not claims.",
    openGraph: {
      title: `@${username} — proof of work`,
      description: "Live apps, real commits and merged PRs — proof, not claims.",
      type: "profile",
    },
  };
}

function toProject(repo: GitHubRepo, story: string | undefined, index: number): Project {
  return {
    title: repo.name,
    story: story || repo.description || "Open-source work pulled from GitHub.",
    stack: [repo.language, ...repo.topics.slice(0, 2)].filter((item): item is string => Boolean(item)),
    demoUrl: repo.homepage,
    repoUrl: repo.htmlUrl,
    accent: accents[index % accents.length],
    icon: icons[index % icons.length],
  };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;

  let github: GitHubProfileData | null = null;
  try {
    github = await fetchGitHubProfile(username);
  } catch {
    github = null;
  }

  const saved = await getSavedProfile(username).catch(() => null);

  if (!github) {
    return (
      <main className="relative min-h-screen">
        <div className="grid-bg absolute inset-0 opacity-30" />
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="text-3xl font-semibold">Could not load @{username}</h1>
          <p className="mt-3 text-sm text-muted">
            GitHub may be rate-limited. Add GITHUB_TOKEN to .env, or view the example profile at
            <a className="text-accent" href="/profile/samakshg11"> /profile/samakshg11</a>.
          </p>
          <p className="mono mt-6 text-[11px] text-muted">Example data for {mockProfile.name} is available locally.</p>
        </div>
      </main>
    );
  }

  const storyByRepo = new Map(saved?.pinned.map((item) => [item.fullName, item.story]) ?? []);
  const chosenRepos: GitHubRepo[] = saved?.pinned.length
    ? saved.pinned
        .map((item) => github.repos.find((repo) => repo.fullName === item.fullName))
        .filter((repo): repo is GitHubRepo => Boolean(repo))
    : github.repos.slice(0, 4);

  const projects = chosenRepos.map((repo, index) => toProject(repo, storyByRepo.get(repo.fullName), index));
  const activeDays = github.heatmap.filter((day) => day > 0).length;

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
            ["active days", activeDays],
            ["merged PRs", github.mergedPrs],
            ["live demos", projects.filter((project) => project.demoUrl).length],
            ["repos", github.repos.length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-line bg-panel p-4">
              <div className="mono text-2xl font-semibold">{value}</div>
              <div className="mono mt-1 text-[10px] uppercase tracking-wider text-muted">{label}</div>
            </div>
          ))}
        </div>

        <div className="mono mt-3 flex items-center gap-2 text-[11px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {github.source === "live" ? "Activity pulled live from GitHub" : "Offline snapshot (GitHub rate-limited)"} · {new Date(github.fetchedAt).toLocaleTimeString()}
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
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {projects.map((project) => <ProjectCard key={project.repoUrl} project={project} />)}
          </div>
        </section>

        <section className="mt-14 rounded-2xl border border-line bg-panel p-6">
          <h2 className="text-lg font-semibold">Consistency</h2>
          <p className="mt-1 text-sm text-muted">Public push events, last 34 weeks.</p>
          <div className="mt-5"><ActivityHeatmap days={github.heatmap} /></div>
        </section>

        <footer className="mono mt-12 flex items-center justify-between border-t border-line pt-6 text-[11px] text-muted">
          <span>ProofBoard · proof, not claims</span>
          <a href="/dashboard" className="inline-flex items-center gap-1 hover:text-accent">Build your own <ArrowUpRight size={11} /></a>
        </footer>
      </div>
    </main>
  );
}
