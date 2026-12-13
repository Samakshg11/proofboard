import type { Metadata } from "next";
import { after } from "next/server";
import Image from "next/image";
import { Github, MapPin, ExternalLink } from "lucide-react";
import { findReadmeDemoLink } from "@/lib/demo-link";
import { fetchGitHubProfile, type GitHubProfileData } from "@/lib/github";
import { getSavedProfile, recordView } from "@/lib/store";
import { ProjectCard } from "@/components/ProjectCard";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { CountUp } from "@/components/CountUp";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { computeStats, selectRepos, toProject } from "@/lib/transform";

// Curated pins and GitHub activity change outside the build. Without this the
// App Router can serve a cached pre-save render from the full route cache.
export const dynamic = "force-dynamic";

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
      <>
        <SiteHeader />
        <main className="relative flex-1">
          <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
          <div className="relative mx-auto max-w-2xl px-6 py-28 text-center">
            <p className="eyebrow">Unavailable</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              We couldn&apos;t load <span className="mono text-muted">@{username}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              {rateLimited
                ? "GitHub is rate-limiting requests right now. Please try this link again in a few minutes."
                : "That GitHub account may not exist or may be private right now. Double-check the username and try again."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <a href={`/profile/${username}`} className="btn btn-primary">Try again</a>
              <a href="/profile/samakshg11" className="btn btn-ghost">See a live example</a>
            </div>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const saved = await getSavedProfile(username).catch(() => null);
  const storyByRepo = new Map(saved?.pinned.map((item) => [item.fullName.toLowerCase(), item.story]) ?? []);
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
    return toProject(repo, storyByRepo.get(repo.fullName.toLowerCase()), index, demoUrl);
  }));
  const stats = computeStats(github, projects);

  // View tracking must never hold up the HTML response.
  after(async () => {
    await recordView(github.login, null).catch(() => null);
  });

  const statItems: [string, number | string][] = [
    ["active days", stats.activeDays],
    ["merged PRs", stats.mergedPrs],
    ["live demos", stats.liveDemos],
    ["public repos", stats.repos],
  ];

  return (
    <>
      <SiteHeader username={github.login} />
      <main className="relative flex-1">
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]" />

        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-14">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-center gap-5">
              <span className="gradient-ring inline-flex rounded-[24px] p-[1.5px] shadow-[0_18px_40px_-24px_rgba(41,151,255,0.6)]">
                <Image
                  src={github.avatarUrl}
                  alt={github.name}
                  width={84}
                  height={84}
                  className="h-[84px] w-[84px] rounded-[22px] border border-black/40 object-cover"
                />
              </span>
              <div>
                <p className="eyebrow">Proof of work</p>
                <h1 className="display-heading-sm mt-2 font-semibold">{github.name}</h1>
                <p className="mono mt-1.5 text-[14px] text-accent">@{github.login}</p>
              </div>
            </div>
            <CopyLinkButton path={`/profile/${github.login}`} />
          </div>

          {github.bio && <p className="mt-6 max-w-2xl text-[14px] leading-relaxed text-muted">{github.bio}</p>}
          {github.location && (
            <p className="mt-2 flex items-center gap-1.5 text-[14px] text-faint">
              <MapPin size={12} /> {github.location}
            </p>
          )}

          <Reveal className="mt-9">
            <div className="surface grid grid-cols-2 divide-white/[0.07] sm:grid-cols-4 sm:divide-x">
              {statItems.map(([label, value]) => (
                <div key={label} className="px-5 py-4">
                  <div className="mono text-2xl font-semibold tabular-nums">
                    <CountUp value={value} />
                  </div>
                  <div className="label mt-1.5">{label}</div>
                </div>
              ))}
            </div>
          </Reveal>

          <div className="mono mt-4 flex flex-wrap items-center gap-2 text-[13px] text-faint">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
            {github.activitySource === "events"
              ? "Public events, last 90 days"
              : github.source === "live"
                ? "Public activity pulled from GitHub"
                : "Offline snapshot"}
            <span className="text-white/15">·</span>
            {new Date(github.fetchedAt).toLocaleString()}
          </div>

          <section className="mt-16">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.13] pb-4">
              <div>
                <h2 className="text-[17px] font-semibold tracking-tight">Shipped work</h2>
                <p className="mt-1 text-[15px] text-muted">Curated projects with live demos, not just repositories.</p>
              </div>
              <a
                href={`https://github.com/${github.login}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-text"
              >
                <Github size={13} /> GitHub <ExternalLink size={11} />
              </a>
            </div>
            {projects.length ? (
              <div className="mt-6 grid gap-5 md:grid-cols-2 xl:gap-6">
                {projects.map((project, index) => (
                  <Reveal key={project.repoUrl} delay={Math.min(index, 4) * 80} className="h-full">
                    <ProjectCard project={project} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-[20px] border border-dashed border-white/[0.15] p-8 text-center text-[14px] text-faint">
                No public projects to show yet. Forks are excluded — add a public repo or pin one from the editor.
              </p>
            )}
          </section>

          <Reveal className="mt-14">
          <section className="surface p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight">Consistency</h2>
              <span className="label">Last 12 months</span>
            </div>
            <p className="mt-1 max-w-xl text-[15px] leading-relaxed text-muted">
              {github.activitySource === "events"
                ? "GitHub's full contribution API is unavailable, so this shows recent public push events instead. Hover a day for the exact count."
                : "Commits, pull requests and reviews. Hover a day for the exact count."}
            </p>
            <div className="mt-6"><ActivityHeatmap
              days={github.heatmap}
              counts={github.heatmapCounts}
              total={github.contributions}
              label={github.activitySource === "events" ? "Public push events, last 90 days" : "Public GitHub activity, last 12 months"}
            /></div>
          </section>
          </Reveal>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
