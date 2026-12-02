import { readFile } from "node:fs/promises";
import path from "node:path";
import { Octokit } from "@octokit/rest";
import { sortReposByQuality } from "@/lib/transform";

export type GitHubRepo = {
  fullName: string;
  name: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  commits: number; // real commits in the last year — the strongest "best work" signal
  pushedAt: string | null;
  fork: boolean;
  archived?: boolean;
};

export type GitHubProfileData = {
  login: string;
  name: string;
  avatarUrl: string;
  bio: string | null;
  location: string | null;
  repos: GitHubRepo[];
  mergedPrs: number;
  heatmap: number[];
  fetchedAt: string;
  source: "live" | "snapshot";
};

function getClient() {
  return new Octokit({ auth: process.env.GITHUB_TOKEN || undefined });
}

async function loadSnapshot(username: string): Promise<GitHubProfileData | null> {
  try {
    const file = path.join(process.cwd(), "data", "snapshots", `${username.toLowerCase()}.json`);
    return JSON.parse(await readFile(file, "utf8")) as GitHubProfileData;
  } catch {
    return null;
  }
}

// The profile page renders on every request. Cache the (rate-limit costly)
// GitHub result for a few minutes so a burst of demo visitors does not
// exhaust the API. Keyed case-insensitively.
const cache = new Map<string, { data: GitHubProfileData; expires: number }>();
const CACHE_MS = 5 * 60 * 1000;

export async function fetchGitHubProfile(username: string): Promise<GitHubProfileData> {
  const key = username.trim().toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;

  const data = await fetchGitHubProfileUncached(username);
  cache.set(key, { data, expires: Date.now() + CACHE_MS });
  return data;
}

async function fetchGitHubProfileUncached(username: string): Promise<GitHubProfileData> {
  const octokit = getClient();

  let user: Awaited<ReturnType<typeof octokit.rest.users.getByUsername>>["data"] | null = null;
  try {
    user = (await octokit.rest.users.getByUsername({ username })).data;
  } catch {
    const snapshot = await loadSnapshot(username);
    if (snapshot) return snapshot;
    throw new Error(`GitHub user "${username}" not found or rate limited, and no local snapshot exists.`);
  }

  let repos: GitHubRepo[] = [];
  try {
    const result = await octokit.rest.repos.listForUser({
      username,
      sort: "updated",
      per_page: 30,
      type: "owner",
    });
    // Forks are kept in the list (not dropped silently) — the selector rejects
    // forks with too few commits attributed to the user.
    repos = result.data.map((repo) => ({
      fullName: repo.full_name,
      name: repo.name,
      description: repo.description,
      htmlUrl: repo.html_url,
      homepage: repo.homepage || null,
      language: repo.language ?? null,
      topics: repo.topics ?? [],
      stars: repo.stargazers_count ?? 0,
      commits: 0, // filled from the GraphQL contribution calendar below
      pushedAt: repo.pushed_at ?? null,
      fork: repo.fork,
      archived: repo.archived ?? false,
    }));
  } catch {
    repos = [];
  }

  let mergedPrs = 0;
  try {
    const result = await octokit.rest.search.issuesAndPullRequests({
      q: `is:pr is:merged author:${username}`,
      per_page: 1,
    });
    mergedPrs = result.data.total_count;
  } catch {
    mergedPrs = 0;
  }

  const { heatmap, commits } = await buildActivity(octokit, username);
  for (const repo of repos) {
    repo.commits = commits[repo.fullName.toLowerCase()] ?? 0;
  }
  repos = sortReposByQuality(repos);

  return {
    login: user.login,
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    location: user.location,
    repos,
    mergedPrs,
    heatmap,
    fetchedAt: new Date().toISOString(),
    source: "live",
  };
}

type ContributionDay = { date: string; contributionCount: number };
type ContributionsResponse = {
  user: {
    contributionsCollection: {
      contributionCalendar: {
        weeks: { contributionDays: ContributionDay[] }[];
      };
    };
    yearContributions: {
      commitContributionsByRepository: {
        repository: { nameWithOwner: string };
        contributions: { totalCount: number };
      }[];
    };
  } | null;
};

const CONTRIBUTIONS_QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!, $fromYear: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
      yearContributions: contributionsCollection(from: $fromYear, to: $to) {
        commitContributionsByRepository(maxRepositories: 100) {
          repository { nameWithOwner }
          contributions(first: 1) { totalCount }
        }
      }
    }
  }
`;

function toGrid(counts: Map<string, number>): number[] {
  const total = 7 * 34;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return Array.from({ length: total }, (_, i) => {
    const date = new Date(today.getTime() - (total - 1 - i) * 86_400_000);
    const count = counts.get(date.toISOString().slice(0, 10)) ?? 0;
    return count === 0 ? 0 : count > 8 ? 4 : count > 5 ? 3 : count > 2 ? 2 : 1;
  });
}

type Activity = { heatmap: number[]; commits: Record<string, number> };

async function buildActivity(
  octokit: Octokit,
  username: string,
): Promise<Activity> {
  // Preferred: full contribution calendar + real per-repo commit counts via GraphQL.
  if (process.env.GITHUB_TOKEN) {
    try {
      const data = await octokit.graphql<ContributionsResponse>(CONTRIBUTIONS_QUERY, {
        login: username,
        from: new Date(Date.now() - 34 * 7 * 86_400_000).toISOString(),
        fromYear: new Date(Date.now() - 365 * 86_400_000).toISOString(),
        to: new Date().toISOString(),
      });
      const counts = new Map<string, number>();
      for (const week of data.user?.contributionsCollection.contributionCalendar.weeks ?? []) {
        for (const day of week.contributionDays) {
          counts.set(day.date, day.contributionCount);
        }
      }
      const commits: Record<string, number> = {};
      for (const entry of data.user?.yearContributions.commitContributionsByRepository ?? []) {
        commits[entry.repository.nameWithOwner.toLowerCase()] = entry.contributions.totalCount;
      }
      return { heatmap: toGrid(counts), commits };
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.warn("[github] GraphQL failed, using events:", error instanceof Error ? error.message.slice(0, 300) : error);
      // Fall through to public events.
    }
  }

  // Fallback: recent public push events (roughly the last 90 days).
  const counts = new Map<string, number>();
  const commits: Record<string, number> = {};
  try {
    const pages = await Promise.all([
      octokit.rest.activity.listPublicEventsForUser({ username, per_page: 100 }),
      octokit.rest.activity.listPublicEventsForUser({ username, per_page: 100, page: 2 }),
      octokit.rest.activity.listPublicEventsForUser({ username, per_page: 100, page: 3 }),
    ]);

    for (const page of pages) {
      for (const event of page.data) {
        if (event.type !== "PushEvent" || !event.created_at) continue;
        const key = event.created_at.slice(0, 10);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        if (event.repo?.name) {
          const name = event.repo.name.toLowerCase();
          const pushed = (event.payload as { commits?: unknown[] } | undefined)?.commits?.length ?? 1;
          commits[name] = (commits[name] ?? 0) + pushed;
        }
      }
    }
  } catch {
    // Empty activity is acceptable — GitHub events are best-effort.
  }

  return { heatmap: toGrid(counts), commits };
}
