import { readFile } from "node:fs/promises";
import path from "node:path";
import { Octokit } from "@octokit/rest";
import { dailyCounts, toGrid } from "@/lib/activity";
import { sortReposByQuality } from "@/lib/transform";
import { redisDelete, redisGet, redisSet } from "@/lib/redis";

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
  publicRepoCount?: number;
  mergedPrs: number;
  heatmap: number[];
  // Exact daily counts behind the bucketed `heatmap`, for precise tooltips.
  heatmapCounts?: number[];
  // GitHub's own 365-day contribution total, so the number matches the profile.
  contributions?: number;
  activitySource?: "graphql" | "events";
  fetchedAt: string;
  source: "live" | "snapshot";
};

function getClient() {
  // A stalled GitHub connection must not hold a serverless function (and the
  // in-flight cache entry) open forever. Fail fast and fall back to a snapshot.
  return new Octokit({
    auth: process.env.GITHUB_TOKEN || undefined,
    request: { timeout: 12_000 },
  });
}

async function loadSnapshot(username: string): Promise<GitHubProfileData | null> {
  try {
    const file = path.join(process.cwd(), "data", "snapshots", `${username.toLowerCase()}.json`);
    const raw = JSON.parse(await readFile(file, "utf8")) as Partial<GitHubProfileData>;
    if (!raw.login || !Array.isArray(raw.repos)) return null;

    // Older snapshots predate `commits`/`heatmapCounts`. Normalise them so the
    // scoring and the exact-count tooltips never see `undefined` where a
    // number is expected.
    const repos = (raw.repos as Partial<GitHubRepo>[]).map((repo) => ({
      fullName: repo.fullName ?? "",
      name: repo.name ?? repo.fullName ?? "",
      description: repo.description ?? null,
      htmlUrl: repo.htmlUrl ?? `https://github.com/${repo.fullName ?? ""}`,
      homepage: repo.homepage ?? null,
      language: repo.language ?? null,
      topics: Array.isArray(repo.topics) ? repo.topics : [],
      stars: typeof repo.stars === "number" ? repo.stars : 0,
      commits: typeof repo.commits === "number" ? repo.commits : 0,
      pushedAt: repo.pushedAt ?? null,
      fork: Boolean(repo.fork),
      archived: Boolean(repo.archived),
    }));

    return {
      login: raw.login,
      name: raw.name ?? raw.login,
      avatarUrl: raw.avatarUrl ?? "",
      bio: raw.bio ?? null,
      location: raw.location ?? null,
      repos,
      publicRepoCount: typeof raw.publicRepoCount === "number" ? raw.publicRepoCount : repos.length,
      mergedPrs: typeof raw.mergedPrs === "number" ? raw.mergedPrs : 0,
      heatmap: Array.isArray(raw.heatmap) ? raw.heatmap : [],
      heatmapCounts: Array.isArray(raw.heatmapCounts) ? raw.heatmapCounts : undefined,
      contributions: typeof raw.contributions === "number"
        ? raw.contributions
        : Array.isArray(raw.heatmapCounts)
          ? raw.heatmapCounts.reduce((sum, count) => sum + count, 0)
          : undefined,
      activitySource: raw.activitySource === "events" || raw.activitySource === "graphql" ? raw.activitySource : undefined,
      fetchedAt: raw.fetchedAt ?? new Date(0).toISOString(),
      source: "snapshot",
    };
  } catch {
    return null;
  }
}

// The profile page renders on every request. Cache the (rate-limit costly)
// GitHub result for a few minutes so a burst of demo visitors does not
// exhaust the API. Keyed case-insensitively.
export const GITHUB_CACHE_VERSION = "v8";
const cache = new Map<string, { data: GitHubProfileData; expires: number; staleUntil: number }>();
const inFlight = new Map<string, Promise<GitHubProfileData>>();
const CACHE_MS = 5 * 60 * 1000;
const STALE_GRACE_MS = 30 * 60 * 1000;

/** Drop cached GitHub data after a save so a newly pinned repo appears at once. */
export async function invalidateGitHubProfile(username: string) {
  const key = username.trim().toLowerCase();
  cache.delete(key);
  inFlight.delete(key);
  await redisDelete(`proofboard:github:${GITHUB_CACHE_VERSION}:${key}`);
}

export async function fetchGitHubProfile(username: string): Promise<GitHubProfileData> {
  const key = username.trim().toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  if (hit && hit.staleUntil > Date.now()) {
    // Stale-while-revalidate keeps public profiles responsive after the
    // freshness window. The next request refreshes the data without making
    // the visitor wait for GitHub.
    void refreshGitHubProfile(key, username);
    return hit.data;
  }

  const shared = await redisGet<GitHubProfileData>(`proofboard:github:${GITHUB_CACHE_VERSION}:${key}`);
  if (shared) {
    const now = Date.now();
    cache.set(key, { data: shared, expires: now + CACHE_MS, staleUntil: now + CACHE_MS + STALE_GRACE_MS });
    return shared;
  }

  return refreshGitHubProfile(key, username);
}

function refreshGitHubProfile(key: string, username: string): Promise<GitHubProfileData> {
  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = fetchGitHubProfileUncached(username)
    .then((data) => {
      const now = Date.now();
      cache.set(key, { data, expires: now + CACHE_MS, staleUntil: now + CACHE_MS + STALE_GRACE_MS });
      void redisSet(`proofboard:github:${GITHUB_CACHE_VERSION}:${key}`, data, Math.ceil((CACHE_MS + STALE_GRACE_MS) / 1000));
      return data;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}

async function fetchGitHubProfileUncached(username: string): Promise<GitHubProfileData> {
  const octokit = getClient();

  // These requests are independent. Running them together makes a cold render
  // cost the slowest call instead of the sum of every call.
  const [userResult, reposResult, prResult, activityResult] = await Promise.allSettled([
    octokit.rest.users.getByUsername({ username }),
    octokit.paginate(octokit.rest.repos.listForUser, {
      username,
      sort: "updated" as const,
      per_page: 100,
      type: "owner" as const,
    }),
    octokit.request("GET /search/issues", {
      q: `is:pr is:merged author:${username}`,
      per_page: 1,
    }),
    buildActivity(octokit, username),
  ]);

  if (userResult.status === "rejected") {
    const snapshot = await loadSnapshot(username);
    if (snapshot) return snapshot;
    throw new Error(`GitHub user "${username}" not found or rate limited, and no local snapshot exists.`);
  }
  const user = userResult.value.data;

  // Forks are kept in the list (not dropped silently) — the selector rejects
  // forks with too few commits attributed to the user.
  const repos: GitHubRepo[] = reposResult.status === "fulfilled"
    ? reposResult.value.map((repo) => ({
        fullName: repo.full_name,
        name: repo.name,
        description: repo.description,
        htmlUrl: repo.html_url,
        homepage: repo.homepage || null,
        language: repo.language ?? null,
        topics: repo.topics ?? [],
        stars: repo.stargazers_count ?? 0,
        commits: 0, // filled from the contribution calendar below
        pushedAt: repo.pushed_at ?? null,
        fork: repo.fork,
        archived: repo.archived ?? false,
      }))
    : [];

  const mergedPrs = prResult.status === "fulfilled" ? prResult.value.data.total_count : 0;

  const { heatmap, counts, commits, total, source: activitySource } = activityResult.status === "fulfilled"
    ? activityResult.value
    : { heatmap: [] as number[], counts: [] as number[], commits: {} as Record<string, number>, total: undefined as number | undefined, source: "events" as const };
  for (const repo of repos) {
    repo.commits = commits[repo.fullName.toLowerCase()] ?? 0;
  }
  const sortedRepos = sortReposByQuality(repos);

  return {
    login: user.login,
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    location: user.location,
    publicRepoCount: user.public_repos,
    mergedPrs,
    repos: sortedRepos,
    heatmap,
    heatmapCounts: counts,
    contributions: total ?? counts.reduce((sum, count) => sum + count, 0),
    activitySource,
    fetchedAt: new Date().toISOString(),
    source: "live",
  };
}

type ContributionDay = { date: string; contributionCount: number };
type ContributionsResponse = {
  user: {
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: number;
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
  query($login: String!, $to: DateTime!, $fromYear: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $fromYear, to: $to) {
        contributionCalendar {
          totalContributions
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

type Activity = { heatmap: number[]; counts: number[]; commits: Record<string, number>; total?: number; source: "graphql" | "events" };

async function buildActivity(
  octokit: Octokit,
  username: string,
): Promise<Activity> {
  // Preferred: full contribution calendar + real per-repo commit counts via GraphQL.
  if (process.env.GITHUB_TOKEN) {
    try {
      const data = await octokit.graphql<ContributionsResponse>(CONTRIBUTIONS_QUERY, {
        login: username,
        fromYear: new Date(Date.now() - 365 * 86_400_000).toISOString(),
        to: new Date().toISOString(),
      });
      const counts = new Map<string, number>();
      const total = data.user?.contributionsCollection.contributionCalendar.totalContributions;
      for (const week of data.user?.contributionsCollection.contributionCalendar.weeks ?? []) {
        for (const day of week.contributionDays) {
          counts.set(day.date, day.contributionCount);
        }
      }
      const commits: Record<string, number> = {};
      for (const entry of data.user?.yearContributions.commitContributionsByRepository ?? []) {
        commits[entry.repository.nameWithOwner.toLowerCase()] = entry.contributions.totalCount;
      }
      const daily = dailyCounts(counts);
      return { heatmap: toGrid(daily), counts: daily, commits, total, source: "graphql" };
    } catch (error) {
      const detail = error instanceof Error ? error.message.slice(0, 300) : String(error);
      console.error("[github] GraphQL failed, using events:", detail);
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

  const daily = dailyCounts(counts);
  return { heatmap: toGrid(daily), counts: daily, commits, source: "events" };
}
