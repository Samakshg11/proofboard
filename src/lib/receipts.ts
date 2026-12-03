import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Octokit } from "@octokit/rest";

// A receipt is a merged pull request the developer authored in their own repo:
// a number and link anyone can open, plus the size of the change and how many
// other people reviewed it. Every field comes from GitHub — nothing is typed in.

export type PrReceipt = {
  number: number;
  title: string;
  url: string;
  repo: string;
  mergedAt: string | null;
  additions: number | null;
  deletions: number | null;
  changedFiles: number | null;
  reviews: number | null;
};

export type RepoReceipts = { receipts: PrReceipt[]; total: number };

const CACHE_MS = 6 * 60 * 60 * 1000;
// Partial results (merged list without diff stats) retry sooner.
const PARTIAL_MS = 60 * 1000;
const MAX_CACHED = 5;

const memory = new Map<string, { value: RepoReceipts; expires: number }>();
const DATA_FILE = path.join(process.cwd(), "data", "receipts.json");

type DiskEntry = { username: string; repo: string; fetchedAt: string; total: number; receipts: PrReceipt[] };
type DiskCache = Record<string, DiskEntry>;

async function readDisk(): Promise<DiskCache> {
  try {
    const parsed = JSON.parse(await readFile(DATA_FILE, "utf8"));
    return parsed && typeof parsed === "object" ? (parsed as DiskCache) : {};
  } catch {
    return {};
  }
}

async function writeDisk(key: string, entry: DiskEntry) {
  try {
    const all = await readDisk();
    all[key] = entry;
    // Keep the file small: receipts are a cache, not a database.
    const keys = Object.keys(all).sort((a, b) => all[b].fetchedAt.localeCompare(all[a].fetchedAt));
    for (const stale of keys.slice(40)) delete all[stale];
    await mkdir(path.dirname(DATA_FILE), { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(all, null, 2), "utf8");
  } catch {
    // A read-only filesystem only costs us an extra fetch.
  }
}

const EMPTY: RepoReceipts = { receipts: [], total: 0 };

/**
 * Merged PRs authored by `username` in one repository, newest first.
 * Returns as many receipts as GitHub will let us enrich; a rate-limited or
 * offline request returns the last cached answer, or nothing at all.
 */
export async function getRepoReceipts(
  username: string,
  fullName: string,
  limit = 3,
): Promise<RepoReceipts> {
  const owner = fullName.split("/")[0];
  const repo = fullName.split("/")[1];
  if (!owner || !repo) return EMPTY;

  const key = `${username.toLowerCase()}/${fullName.toLowerCase()}`;
  const hit = memory.get(key);
  if (hit && hit.expires > Date.now()) return slice(hit.value, limit);

  const disk = await readDisk();
  const cached = disk[key];
  const cachedValue: RepoReceipts | null = cached
    ? { receipts: Array.isArray(cached.receipts) ? cached.receipts : [], total: cached.total ?? 0 }
    : null;
  const fresh = cached ? Date.now() - new Date(cached.fetchedAt).getTime() < CACHE_MS : false;
  if (cachedValue && fresh) {
    memory.set(key, { value: cachedValue, expires: Date.now() + CACHE_MS });
    return slice(cachedValue, limit);
  }

  let live: { value: RepoReceipts; complete: boolean } | null = null;
  try {
    live = await fetchReceipts(username, owner, repo, fullName, MAX_CACHED);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[receipts] GitHub lookup failed:", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  if (!live) {
    // Keep showing yesterday's receipts rather than an empty section during a
    // rate-limit window.
    return cachedValue ? slice(cachedValue, limit) : EMPTY;
  }

  memory.set(key, { value: live.value, expires: Date.now() + (live.complete ? CACHE_MS : PARTIAL_MS) });
  if (live.complete) {
    await writeDisk(key, {
      username,
      repo: fullName,
      fetchedAt: new Date().toISOString(),
      total: live.value.total,
      receipts: live.value.receipts,
    });
  }
  return slice(live.value, limit);
}

function slice(value: RepoReceipts, limit: number): RepoReceipts {
  return { receipts: value.receipts.slice(0, Math.max(1, limit)), total: value.total };
}

async function fetchReceipts(
  username: string,
  owner: string,
  repo: string,
  fullName: string,
  limit: number,
): Promise<{ value: RepoReceipts; complete: boolean }> {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN || undefined });

  // One search covers the merged list — cheap and rate-limit friendly.
  const search = await octokit.rest.search.issuesAndPullRequests({
    q: `repo:${owner}/${repo} is:pr is:merged author:${username}`,
    sort: "updated",
    order: "desc",
    per_page: Math.min(limit, 5),
  });

  const total = search.data.total_count ?? 0;
  const items = search.data.items ?? [];
  let complete = true;

  const receipts = await Promise.all(
    items.map(async (item): Promise<PrReceipt> => {
      const base: PrReceipt = {
        number: item.number,
        title: item.title,
        url: item.html_url,
        repo: fullName,
        mergedAt: item.pull_request?.merged_at ?? null,
        additions: null,
        deletions: null,
        changedFiles: null,
        reviews: null,
      };

      try {
        // Diff size comes from the PR itself; reviews come from its timeline.
        // Both are best-effort: a receipt with only a number and link is still
        // verifiable proof.
        const [pull, reviews] = await Promise.all([
          octokit.rest.pulls.get({ owner, repo, pull_number: item.number }),
          octokit.rest.pulls.listReviews({ owner, repo, pull_number: item.number, per_page: 100 }),
        ]);
        const reviewers = new Set(
          reviews.data
            .map((review) => review.user?.login?.toLowerCase())
            .filter((login): login is string => Boolean(login) && login !== username.toLowerCase()),
        );
        return {
          ...base,
          mergedAt: pull.data.merged_at ?? base.mergedAt,
          additions: pull.data.additions ?? 0,
          deletions: pull.data.deletions ?? 0,
          changedFiles: pull.data.changed_files ?? 0,
          reviews: reviewers.size,
        };
      } catch {
        complete = false;
        return base;
      }
    }),
  );

  return { value: { receipts, total }, complete };
}

/** Satori cannot fetch a font mid-render, so share cards stay ASCII-only. */
export function asciiText(value: string, max: number): string {
  const clean = value
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? `${clean.slice(0, max - 3).trimEnd()}...` : clean;
}
