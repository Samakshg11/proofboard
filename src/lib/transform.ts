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

// Deterministic ranking: outside validation (stars) → real work (commits in the
// last year) → how presentable the repo is. Ties keep GitHub's original order.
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

// A learning exercise can have hundreds of commits (tutorials, clones, portfolios).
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

export type ProjectCategory =
  | "fullstack"
  | "backend/api"
  | "frontend"
  | "data/ml"
  | "systems/devops"
  | "mobile"
  | "other";

const CATEGORY_KEYWORDS: { category: ProjectCategory; patterns: RegExp[] }[] = [
  { category: "backend/api", patterns: [/\bapi\b/i, /backend/, /server/, /express/i, /django/, /fastapi/, /rest/] },
  { category: "data/ml", patterns: [/\bml\b/i, /machine.?learning/, /database|sql|mongo|prisma|sqlalchemy|redis|postgres|orm/i] },
  { category: "systems/devops", patterns: [/docker/i, /ci\b/, /kubernetes/, /terraform/, /cloud/i] },
  { category: "mobile", patterns: [/ios|swift/i, /android|kotlin|flutter/i] },
];

export function inferCategory(repo: GitHubRepo): ProjectCategory {
  const haystack = `${repo.name} ${repo.description ?? ""} ${repo.language ?? ""} ${repo.topics.join(" ")}`.toLowerCase();
  for (const { category, patterns } of CATEGORY_KEYWORDS) {
    if (patterns.some((pattern) => pattern.test(haystack))) return category;
  }
  if (repo.language && /^(react|vue|angular|svelte|html|css|tailwind)/i.test(repo.language)) return "frontend";
  if (repo.language && /^(python|go|rust|java|node|typescript|javascript|c#|ruby|php)/i.test(repo.language)) return "backend/api";
  return "other";
}

export type BreakdownKey = "engineering_depth" | "code_substance" | "testing" | "docs" | "shipping" | "ownership";
export type Breakdown = Record<BreakdownKey, number>;

export type RepoScore = {
  repo: string;
  category: ProjectCategory;
  score: number;
  breakdown: Breakdown;
  evidence: string[];
  red_flags: string[];
  llmSummary?: string;
  talkingPoints?: string[];
};

export type SelectionOutput = {
  username: string;
  generated_at: string;
  selected: RepoScore[];
  rejected: { repo: string; reason: string }[];
  warnings: string[];
};

export type RepoForScoring = {
  fullName: string;
  name: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  commits: number;
  archived?: boolean;
};

const MAX_WEIGHT: Record<BreakdownKey, number> = {
  engineering_depth: 35,
  code_substance: 25,
  testing: 15,
  docs: 10,
  shipping: 10,
  ownership: 5,
};

export type ScoreResult = { breakdown: Breakdown; earned: number; evidence: string[] };

export function scoreRepo(repo: RepoForScoring): ScoreResult {
  const breakdown: Breakdown = { engineering_depth: 0, code_substance: 0, testing: 0, docs: 0, shipping: 0, ownership: 0 };

  // A. Engineering depth (max 35): backend/data/API presence is the strongest
  // real signal we can compute without a full source-tree crawl.
  if (repo.commits > 0) breakdown.engineering_depth += 8;
  if (repo.language && /^(python|go|rust|java|node|typescript|javascript|c#|ruby|php)/i.test(repo.language)) breakdown.engineering_depth += 4;
  if (repo.topics.some((topic) => /sql|database|db|orm|mongo|redis|postgres|prisma|mongo/i.test(topic))) breakdown.engineering_depth += 4;
  if (repo.topics.some((topic) => /api|backend|server|graphql|rest/i.test(topic))) breakdown.engineering_depth += 2;
  breakdown.engineering_depth = Math.min(breakdown.engineering_depth, MAX_WEIGHT.engineering_depth);

  // B. Code substance (max 25): log-scaled commit volume stands in for LOC depth.
  breakdown.code_substance = Math.min(MAX_WEIGHT.code_substance, Math.round(Math.log2(1 + repo.commits) * 10));

  // C. Testing (max 15): not scored without source/test scans.
  breakdown.testing = 0;
  // D. Documentation (max 10).
  breakdown.docs = repo.description?.trim() ? 2 : 0;
  // E. Shipping (max 10).
  breakdown.shipping = repo.homepage ? 2 : 0;
  // F. Ownership (max 5): presence of user-authored commits.
  breakdown.ownership = repo.commits > 0 ? 2 : 0;

  const earned = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  const evidence = [
    repo.description?.trim() ? "described on GitHub" : null,
    repo.commits > 0 ? `${repo.commits} commits in the last year` : null,
    repo.homepage ? "live demo link" : null,
    ...(repo.topics.length ? [`${repo.topics.length} topics`] : []),
  ].filter((item): item is string => Boolean(item));

  return { breakdown, earned, evidence };
}

export function finalScore(repo: RepoForScoring, llm?: { problem_clarity: number; design_quality: number; complexity_handled: number; code_readability: number; one_line_summary: string }): number {
  const { breakdown } = scoreRepo(repo);
  const earned = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  const heuristicNorm10 = (earned / 100) * 10;
  const llmValues = llm
    ? [llm.problem_clarity, llm.design_quality, llm.complexity_handled, llm.code_readability].filter((value) => Number.isFinite(value))
    : [];
  const llmNorm10 = llmValues.length ? ((llmValues.reduce((a, b) => a + b, 0) / llmValues.length) / 10) * 10 : 0;
  const combined = 0.6 * heuristicNorm10 + 0.4 * llmNorm10;
  return Math.round(Math.min(10, Math.max(0, combined)) * 10);
}

export function selectTopN(
  repos: GitHubRepo[],
  top_n: number,
  llmScores?: Partial<Record<string, { problem_clarity: number; design_quality: number; complexity_handled: number; code_readability: number; one_line_summary: string }>>,
): SelectionOutput {
  const warnings: string[] = [];
  const selected: RepoScore[] = [];
  const rejected: { repo: string; reason: string }[] = [];
  const recommended = partitionRepos(repos).recommended;

  for (const repo of recommended.slice(0, Math.max(1, Math.min(top_n, 8)))) {
    selected.push({
      repo: repo.fullName,
      category: inferCategory(repo),
      score: finalScore(repo, llmScores?.[repo.fullName]),
      breakdown: scoreRepo(repo).breakdown,
      evidence: scoreRepo(repo).evidence,
      red_flags: [],
      llmSummary: llmScores?.[repo.fullName]?.one_line_summary,
      talkingPoints: [],
    });
  }

  for (const repo of repos) {
    if (recommended.some((item) => item.fullName === repo.fullName)) continue;
    rejected.push({ repo: repo.fullName, reason: "no shipped-work signal (description, topics or stars)" });
  }

  return { username: "", generated_at: new Date().toISOString(), selected, rejected, warnings };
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
