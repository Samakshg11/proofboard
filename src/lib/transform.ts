import type { GitHubProfileData, GitHubRepo } from "@/lib/github";
import { accents, icons, type Project } from "@/lib/mock-data";

export function toProject(repo: GitHubRepo, story: string | undefined, index: number): Project {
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

export function selectRepos(repos: GitHubRepo[], pinned: { fullName: string }[]): GitHubRepo[] {
  if (!pinned.length) return repos.slice(0, 4);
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
