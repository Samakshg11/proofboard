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

export function toProject(
  repo: GitHubRepo,
  story: string | undefined,
  index: number,
  demoUrl?: string | null,
): Project {
  return {
    title: repo.name,
    story: story || fallbackStory(repo),
    stack: [repo.language, ...repo.topics.slice(0, 2)].filter((item): item is string => Boolean(item)),
    // An explicit link on the pin wins over GitHub's homepage field.
    demoUrl: demoUrl || repo.homepage || null,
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
    b.stars - a.stars || (b.commits ?? 0) - (a.commits ?? 0) || completeness(b) - completeness(a)
  );
}

// Names that *suggest* a learning exercise. They are down-ranked, never hidden:
// a repo named "portfolio" or "chat-app" can still be someone's best work.
const LEARNING_NAME = /(learn|tutorial|practice|clone|playground|assignment|bootcamp|course|sample|exercise|demo|test|todo|calculator|hello|leetcode|dsa|my-first)/i;
// Generic implementation labels are useful for finding a repo, but are weak
// evidence of a distinctive shipped project when GitHub provides no description
// or topics. They remain selectable; this only prevents them winning on commit
// volume alone.
const GENERIC_NAME = /^(chat[-_ ]?app|cms[-_ ]?backend|frontend[-_ ]?backend|user[-_ ]?management|admin[-_ ]?dashboard|weather[-_ ]?app|e[-_ ]?commerce|my[-_ ]?portfolio)$/i;

export function isProjectLike(repo: GitHubRepo): boolean {
  if (repo.archived) return false;
  if (repo.fork && (repo.commits ?? 0) < 5) return false;
  return (repo.commits ?? 0) > 0 || Boolean(repo.description?.trim()) || repo.topics.length > 0 || repo.stars > 0;
}

export function partitionRepos(repos: GitHubRepo[]): { recommended: GitHubRepo[]; other: GitHubRepo[] } {
  // Every original repository is choosable. A missing description or a
  // tutorial-sounding name only lowers the ranking — it must never remove the
  // repo from the editor. Forks and archived repos remain available under the
  // expanded "other" list.
  const eligible = (repo: GitHubRepo) => !repo.fork && !repo.archived;
  return {
    recommended: repos.filter(eligible),
    other: repos.filter((repo) => !eligible(repo)),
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
  { category: "data/ml", patterns: [/machine.?learning/i, /database|sql|mongo|prisma|sqlalchemy|redis|postgres|orm/i] },
  { category: "systems/devops", patterns: [/docker/i, /\bci\b/, /kubernetes/, /terraform/, /cloud/i] },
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

export type LlmScoreSummary = {
  problem_clarity: number;
  design_quality: number;
  complexity_handled: number;
  code_readability: number;
  one_line_summary: string;
  talking_points?: string[];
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
  pushedAt?: string | null;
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

// Heuristic sub-scores for one repo. Every value is derived only from signals the
// GitHub API already exposes — nothing is fabricated. Signals that would require a
// source-tree scan (test files, error handling, env config) are honestly scored as 0.
export function scoreRepo(repo: RepoForScoring): ScoreResult {
  const breakdown: Breakdown = { engineering_depth: 0, code_substance: 0, testing: 0, docs: 0, shipping: 0, ownership: 0 };

  // A. Engineering depth (max 35): backend / data / API signals.
  if (repo.commits > 0) breakdown.engineering_depth += 8;
  if (repo.language && /^(python|go|rust|java|node|typescript|javascript|c#|ruby|php)/i.test(repo.language)) breakdown.engineering_depth += 4;
  if (repo.topics.some((topic) => /sql|database|db|orm|mongo|redis|postgres|prisma|mongo/i.test(topic))) breakdown.engineering_depth += 6;
  if (repo.topics.some((topic) => /auth|passport|jwt|oauth|sanitiz|valid/i.test(topic))) breakdown.engineering_depth += 6;
  breakdown.engineering_depth = Math.min(breakdown.engineering_depth, MAX_WEIGHT.engineering_depth);

  // B. Code substance (max 25): log-scaled commit volume stands in for depth.
  breakdown.code_substance = Math.min(MAX_WEIGHT.code_substance, Math.round(Math.log2(1 + repo.commits) * 10));

  // C. Testing (max 15): not scored without a source/test scan.
  breakdown.testing = 0;

  // D. Documentation (max 10): a real description is the only README proxy we have.
  breakdown.docs = repo.description?.trim() ? 2 : 0;

  // E. Shipping (max 10): live demo link plus recent push.
  let shipping = repo.homepage ? 2 : 0;
  if (repo.pushedAt && Date.now() - new Date(repo.pushedAt).getTime() < 365.25 * 24 * 60 * 60 * 1000) shipping += 2;
  breakdown.shipping = Math.min(shipping, MAX_WEIGHT.shipping);

  // F. Ownership (max 5): user-authored commits present in the repo.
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

// Final 0-10 score: 60% deterministic heuristic + 40% LLM average (0-10) when available.
// Falls back to the heuristic alone when the LLM step is unavailable.
export function finalScore(repo: RepoForScoring, llm?: LlmScoreSummary): number {
  const { breakdown } = scoreRepo(repo);
  const heuristic = (
    0.35 * (breakdown.engineering_depth / MAX_WEIGHT.engineering_depth) +
    0.25 * (breakdown.code_substance / MAX_WEIGHT.code_substance) +
    0.15 * (breakdown.testing / MAX_WEIGHT.testing) +
    0.1 * (breakdown.docs / MAX_WEIGHT.docs) +
    0.1 * (breakdown.shipping / MAX_WEIGHT.shipping) +
    0.05 * (breakdown.ownership / MAX_WEIGHT.ownership)
  ) * 10;
  const llmValues = llm
    ? [llm.problem_clarity, llm.design_quality, llm.complexity_handled, llm.code_readability].filter((value) => Number.isFinite(value))
    : [];
  // No LLM data: the deterministic heuristic stands on its own (0–10).
  // With LLM data: 60% heuristic + 40% LLM average — both already on 0–10,
  // so no extra /10 here or the LLM contribution would be ten times too small.
  if (!llmValues.length) return Math.min(10, Math.max(0, heuristic));
  const llmAvg = llmValues.reduce((a, b) => a + b, 0) / llmValues.length;
  const combined = 0.6 * heuristic + 0.4 * llmAvg;
  return Math.min(10, Math.max(0, combined));
}

// Why a repo is unlikely to be a top recommendation. This is used for the
// transparent rejected list, not as a hard filter: every repo stays selectable.
export function hardExcludeReason(repo: GitHubRepo): string | null {
  if (repo.archived) return "archived repository";
  if (repo.fork && repo.commits < 5) return "fork with fewer than 5 commits attributed to the user";
  if (repo.commits <= 0) return "no commits authored in the last year";
  if (LEARNING_NAME.test(repo.name)) return "tutorial or learning-project name";
  return null;
}

export function selectTopN(
  username: string,
  repos: GitHubRepo[],
  top_n: number,
  llmScores?: Partial<Record<string, LlmScoreSummary>>,
): SelectionOutput {
  const warnings: string[] = [];
  const selected: RepoScore[] = [];
  const limit = Math.max(1, Math.min(top_n, 8));

  // Rank every repo the user actually owns. A missing description, a quiet
  // year or a tutorial-sounding name lowers the score, but never removes a
  // project from the shortlist. The previous hard filters left active accounts
  // with only the two described repos and made the other 38 unreachable.
  const candidates = repos
    .filter((repo) => !repo.archived && !(repo.fork && (repo.commits ?? 0) < 5))
    .map((repo) => {
      const scoring = toScoringRepo(repo);
      const result = scoreRepo(scoring);
      const base = finalScore(scoring, llmScores?.[repo.fullName]);
      const genericUndescribed =
        GENERIC_NAME.test(repo.name) && !repo.description?.trim() && repo.topics.length === 0;
      const final = LEARNING_NAME.test(repo.name)
        ? base * 0.75
        : genericUndescribed
          ? base * 0.8
          : base;
      return { repo, result, final };
    })
    .sort((a, b) => b.final - a.final);

  const picked = new Set<string>();

  const add = (candidate: (typeof candidates)[number]) => {
    if (selected.length >= limit) return;
    const key = candidate.repo.fullName.toLowerCase();
    if (picked.has(key)) return;
    picked.add(key);
    selected.push({
      repo: candidate.repo.fullName,
      category: inferCategory(candidate.repo),
      score: Math.round(candidate.final * 10),
      breakdown: candidate.result.breakdown,
      evidence: candidate.result.evidence.slice(0, 3),
      red_flags: [],
      llmSummary: llmScores?.[candidate.repo.fullName]?.one_line_summary,
      talkingPoints: llmScores?.[candidate.repo.fullName]?.talking_points ?? [],
    });
  };

  // 1) Highest-scoring projects with authored commits, regardless of type —
  //    "best four" should mean best four, not two per category.
  for (const candidate of candidates) {
    if (selected.length >= limit) break;
    if (candidate.repo.commits <= 0) continue;
    add(candidate);
  }
  // 2) Fall back to older/quieter projects so small accounts still get picks.
  for (const candidate of candidates) {
    if (selected.length >= limit) break;
    add(candidate);
  }

  const selectedNames = new Set(selected.map((item) => item.repo));
  const rejected: { repo: string; reason: string }[] = [];
  for (const repo of repos) {
    if (selectedNames.has(repo.fullName)) continue;
    rejected.push({ repo: repo.fullName, reason: hardExcludeReason(repo) ?? `outside the top ${limit} ranked candidates` });
  }

  if (selected.length === 0) warnings.push("No repositories passed quality checks for this account yet.");

  return {
    username,
    generated_at: new Date().toISOString(),
    selected,
    rejected,
    warnings,
  };
}

function toScoringRepo(repo: GitHubRepo): RepoForScoring {
  return {
    fullName: repo.fullName,
    name: repo.name,
    description: repo.description,
    homepage: repo.homepage,
    language: repo.language,
    topics: repo.topics,
    stars: repo.stars,
    commits: repo.commits ?? 0,
    archived: repo.archived,
    pushedAt: repo.pushedAt ?? null,
  };
}

export function selectRepos(repos: GitHubRepo[], pinned: { fullName: string }[]): GitHubRepo[] {
  if (!pinned.length) {
    const recommended = partitionRepos(repos).recommended;
    return (recommended.length ? recommended : repos).slice(0, 4);
  }

  // Saved picks are authoritative. They must never be silently dropped just
  // because GitHub returned a different case or temporarily omitted a repo.
  const seen = new Set<string>();
  const chosen = pinned.filter((item) => {
    const key = item.fullName.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 4);

  return chosen.map((item) => {
    const match = repos.find((repo) => repo.fullName.toLowerCase() === item.fullName.trim().toLowerCase());
    if (match) return match;

    const name = item.fullName.split("/").pop() || "project";
    return {
      fullName: item.fullName,
      name,
      description: null,
      htmlUrl: `https://github.com/${item.fullName}`,
      homepage: null,
      language: null,
      topics: [],
      stars: 0,
      commits: 0,
      pushedAt: null,
      fork: false,
      archived: false,
    } satisfies GitHubRepo;
  });
}

export function computeStats(github: GitHubProfileData, projects: Project[]) {
  return {
    activeDays: github.heatmap.filter((day) => day > 0).length,
    mergedPrs: github.mergedPrs,
    liveDemos: projects.filter((project) => project.demoUrl).length,
    contributions: github.contributions ?? github.heatmapCounts?.reduce((sum, count) => sum + count, 0) ?? 0,
    // GitHub's own count is the real total; the list now fetches every repo.
    repos: github.publicRepoCount ?? github.repos.length,
  };
}
