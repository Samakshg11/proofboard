import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Github, Star, GitCommitHorizontal, GitPullRequest } from "lucide-react";
import { findReadmeDemoLink } from "@/lib/demo-link";
import { fetchGitHubProfile, type GitHubRepo } from "@/lib/github";
import { getRepoReceipts } from "@/lib/receipts";
import { getSavedProfile } from "@/lib/store";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ username: string; repo: string }> };

async function resolveProject(username: string, repoKey: string) {
  const key = decodeURIComponent(repoKey).toLowerCase();
  const github = await fetchGitHubProfile(username).catch(() => null);
  if (!github) return null;

  const repo: GitHubRepo | undefined = github.repos.find(
    (item) => item.name.toLowerCase() === key || item.fullName.toLowerCase() === key,
  );
  if (!repo) return null;

  const saved = await getSavedProfile(username).catch(() => null);
  const pin = saved?.pinned.find((item) => item.fullName.toLowerCase() === repo.fullName.toLowerCase());

  const demoUrl =
    pin?.demoUrl || repo.homepage || (await findReadmeDemoLink(repo.fullName).catch(() => null));

  return {
    github,
    repo,
    story: pin?.story || repo.description || "No story added yet.",
    demoUrl,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username, repo } = await params;
  const resolved = await resolveProject(username, repo).catch(() => null);
  const name = resolved?.repo.name ?? decodeURIComponent(repo);
  const story = resolved?.story ?? "Live apps, real commits and merged PRs — proof, not claims.";
  const title = `@${username}/${name} — proof of work`;
  const image = `/api/og/project?username=${encodeURIComponent(username)}&repo=${encodeURIComponent(name)}`;

  return {
    title: `${name} by @${username} — ProofBoard`,
    description: story.slice(0, 200),
    openGraph: {
      title,
      description: story.slice(0, 200),
      type: "article",
      images: [{ url: image, width: 1200, height: 630, alt: `${name} by @${username}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: story.slice(0, 200),
      images: [image],
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { username, repo } = await params;
  const resolved = await resolveProject(username, repo);

  if (!resolved) {
    return (
      <>
        <SiteHeader />
        <main className="relative flex-1">
          <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
          <div className="relative mx-auto max-w-2xl px-6 py-28 text-center">
            <p className="eyebrow">Not found</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              That project isn&apos;t on this profile
            </h1>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted">
              Repositories are only shown once they are pinned or public on GitHub. Check the link, or open the full
              profile.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link href={`/profile/${username}`} className="btn btn-primary">
                Open @{username}
              </Link>
              <Link href="/explore" className="btn btn-ghost">
                Explore builders
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const { github, repo: project, story, demoUrl } = resolved;
  // PR receipts are the strongest claim on this page: a link, a diff size and a
  // review count that anyone can audit. A failed lookup just hides the section.
  const { receipts, total } = await getRepoReceipts(github.login, project.fullName, 3).catch(() => ({
    receipts: [],
    total: 0,
  }));
  const facts = [
    { icon: GitCommitHorizontal, value: `${project.commits ?? 0}`, label: "commits in the last year" },
    { icon: Star, value: `${project.stars}`, label: "stars from other developers" },
    ...(total > 0
      ? [{ icon: GitPullRequest, value: `${total}`, label: "merged pull requests by you" }]
      : []),
  ];
  const mergedOn = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "merged";

  return (
    <>
      <SiteHeader username={github.login} />
      <main className="relative flex-1">
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[460px]" />

        <div className="relative mx-auto max-w-5xl px-6 pb-24 pt-10">
          <Link
            href={`/profile/${github.login}`}
            className="inline-flex items-center gap-1.5 text-[14px] text-faint transition-colors hover:text-text"
          >
            <ArrowLeft size={13} /> {github.name} · proof profile
          </Link>

          <Reveal className="mt-8">
            <div className="surface top-sheen overflow-hidden p-7 sm:p-10">
              <div className="flex flex-wrap items-center gap-3">
                <span className="mono rounded-full border border-accent/30 bg-accent/[0.08] px-3 py-1 text-[12px] uppercase tracking-[0.18em] text-accent-2">
                  Project receipt
                </span>
                <span className="mono text-[13px] text-faint">@{github.login}</span>
                {project.language && (
                  <span className="mono rounded-full border border-white/[0.14] px-2.5 py-1 text-[12px] text-muted">
                    {project.language}
                  </span>
                )}
              </div>

              <h1 className="mt-5 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">{project.name}</h1>
              <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{story}</p>

              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                {demoUrl && (
                  <a href={demoUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                    Open live demo <ArrowUpRight size={14} />
                  </a>
                )}
                <a href={project.htmlUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
                  <Github size={14} /> Source on GitHub
                </a>
                <CopyLinkButton path={`/p/${github.login}/${project.name}`} label="Copy project link" />
              </div>

              <div
                className={`mt-9 grid gap-px overflow-hidden rounded-2xl border border-white/[0.1] bg-white/[0.07] ${
                  facts.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                {facts.map((fact) => (
                  <div key={fact.label} className="bg-ink px-5 py-4">
                    <div className="mono flex items-center gap-2 text-2xl font-semibold tabular-nums">
                      <fact.icon size={16} className="text-faint" />
                      {fact.value}
                    </div>
                    <div className="label mt-1.5">{fact.label}</div>
                  </div>
                ))}
              </div>

              {project.topics.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5">
                  {project.topics.slice(0, 8).map((topic) => (
                    <span
                      key={topic}
                      className="mono rounded-md border border-white/[0.13] bg-white/[0.05] px-2 py-1 text-[12px] text-muted"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Reveal>

          {receipts.length > 0 && (
            <Reveal className="mt-6" delay={80}>
              <section className="surface overflow-hidden">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.1] px-6 py-5">
                  <div>
                    <h2 className="text-[17px] font-semibold tracking-tight">Merged pull requests</h2>
                    <p className="mt-1 text-[14px] leading-relaxed text-muted">
                      Work that landed in this repo, opened and merged by @{github.login}.
                    </p>
                  </div>
                  <span className="label">
                    {total} merged{total > receipts.length ? ` · ${receipts.length} shown` : ""}
                  </span>
                </div>
                <ul className="divide-y divide-white/[0.08]">
                  {receipts.map((receipt) => (
                    <li key={receipt.number}>
                      <a
                        href={receipt.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex flex-wrap items-center gap-x-3 gap-y-1.5 px-6 py-4 transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="mono shrink-0 rounded-md border border-white/[0.13] bg-white/[0.05] px-2 py-0.5 text-[12px] text-faint">
                          #{receipt.number}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-text/90 transition-colors group-hover:text-text">
                          {receipt.title}
                        </span>
                        {receipt.additions !== null && receipt.deletions !== null && (
                          <span className="mono shrink-0 text-[13px] tabular-nums">
                            <span className="text-[#63d59f]">+{receipt.additions}</span>{" "}
                            <span className="text-[#e08a94]">-{receipt.deletions}</span>
                          </span>
                        )}
                        <span className="mono w-full shrink-0 text-[12px] text-faint sm:w-auto">
                          {[
                            receipt.changedFiles !== null ? `${receipt.changedFiles} files` : null,
                            receipt.reviews !== null
                              ? `${receipt.reviews} ${receipt.reviews === 1 ? "review" : "reviews"}`
                              : null,
                            mergedOn(receipt.mergedAt),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <ArrowUpRight
                          size={13}
                          className="shrink-0 text-faint transition-colors group-hover:text-text"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          )}

          <Reveal className="mt-6" delay={160}>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-white/[0.03] px-5 py-4 text-[14px] text-faint">
              <span>
                Every number here is read from GitHub — commits, stars, diff sizes and reviews are not typed in by hand.
              </span>
              <Link
                href={`/profile/${github.login}`}
                className="inline-flex items-center gap-1 text-muted transition-colors hover:text-text"
              >
                See all shipped work <ArrowUpRight size={12} />
              </Link>
            </div>
          </Reveal>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
