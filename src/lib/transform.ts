import type { GitHubProfileData, GitHubRepo } from "@/lib/github";
import { accents, icons, type Project } from "@/lib/mock-data";

function fallbackStory(repo: GitHubRepo): string {
  if (repo.description) return repo.description;
  const parts = [
    repo.language ? `built in ${repo.language}` : null,
    repo.topics.length ? `topics: ${repo.topics.slice(0, 3).join(", ")}` : null,
    repo.stars ? `${repo.stars} stars` : null,
  ].filter((item): item is string => Boolean(item));
  return parts.length ? `Public GitHub project — ${parts.join(" · ")}.` : "Public repository on GitHub.";
}

export function toProject(repo: GitHubRepo, story: string | undefined, index: number): Project {
  return {
    title: repo.name,
    story: story || fallbackStory(repo),
    stack: [repo.language, ...repo.topics.slice(0, 2)].filter((item): item is string => Boolean(item)),
    demoUrl: repo.homepage,
    repoUrl: repo.htmlUrl,
    stars: repo.stars,
    commits: repo.commits ?? 0,
    accent: accents[index % accents.length],
    icon: icons[index % icons.length],
  };
}

// Deterministic "best projects" ranking. Gemini never chooses projects —
// it only drafts the one-line stories a builder then reviews.
// Order: outside validation (stars) → real work put in (commits in the last
// year) → how presentable the repo is. Ties keep GitHub's original order.
export function sortReposByQuality<T extends {
  stars: number;
  commits?: number;
  description: string | null;
  homepage: string | null;
  topics: string[];
  language: string | null;
}>(repos: T[]): T[] {
  const completeness = (repo: T) =>
    (repo.description ? 2 : 0) +
    (repo.homepage ? 1 : 0) +
    (repo.topics.length ? 1 : 0) +
    (repo.language ? 1 : 0);
  return [...repos].sort((a, b) =>
    b.stars - a.stars ||
    (b.commits ?? 0) - (a.commits ?? 0) ||
    completeness(b) - completeness(a)
  );
}

// A learning exercise can have hundreds of commits (tutorials, clones,
// portfolios). Commits measure activity, not whether something is a project.
// Only recommend repos that show a real project signal.
const LEARNING_NAME = /(learn|tutorial|practice|clone|playground|assignment|bootcamp|course|sample|exercise|demo|test)/i;

export function isProjectLike(repo: GitHubRepo): boolean {
  if (LEARNING_NAME.test(repo.name)) return false;
  return Boolean(repo.description?.trim()) || repo.topics.length > 0 || repo.stars > 0;
}

export function partitionRepos(repos: GitHubRepo[]): { recommended: GitHubRepo[]; other: GitHubRepo[] } {
  return {
    recommended: repos.filter(isProjectLike),
    other: repos.filter((repo) => !isProjectLike(repo)),
  };
}

export function rankingReasons(repo: GitHubRepo): string[] {
  const reasons: string[] = [];
  if (repo.description?.trim()) reasons.push("described on GitHub");
  if (repo.topics.length) reasons.push(`${repo.topics.length} topics`);
  if (repo.stars > 0) reasons.push(`${repo.stars} stars from other developers`);
  if (repo.homepage) reasons.push("live demo link");
  if (repo.commits > 0) reasons.push(`${repo.commits} commits in the last year`);
  return reasons;
}

export function selectRepos(repos: GitHubRepo[], pinned: { fullName: string }[]): GitHubRepo[] {
  if (!pinned.length) {
    const recommended = partitionRepos(repos).recommended;
    return (recommended.length ? recommended : repos).slice(0, 4);
  }
  return pinned
    .map((item) => repos.find((repo) => repo.fullName === item.fullName))
    .filter((repo): repo is GitHubRepo => Boolean(repo));
}

export function computeStats(github: GitHubProfileData, projects: Project[]) {
  return {
    activeDays: github.heatmap.filter((day) => day > 0).length,
    mergedPrs: github.mergedPrs,
    liveDemos: projects.filter((project) => project.demoUrl).length,
    repos: github.repos.length,
  };
}
