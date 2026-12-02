import { describe, expect, it } from "vitest";
import { computeStats, isProjectLike, partitionRepos, selectRepos, sortReposByQuality, toProject } from "./transform";
import type { GitHubProfileData, GitHubRepo } from "./github";

const repo = (name: string, homepage: string | null = null): GitHubRepo => ({
  fullName: `sam/${name}`,
  name,
  description: `${name} description`,
  htmlUrl: `https://github.com/sam/${name}`,
  homepage,
  language: "TypeScript",
  topics: ["react"],
  stars: 5,
  commits: 20,
  pushedAt: null,
  fork: false,
});

describe("selectRepos", () => {
  it("defaults to the first four repos (caller passes them star-sorted)", () => {
    const repos = ["a", "b", "c", "d", "e"].map((name) => repo(name));
    expect(selectRepos(repos, []).map((item) => item.name)).toEqual(["a", "b", "c", "d"]);
  });

  it("uses curated pins in order and drops missing repos", () => {
    const repos = [repo("a"), repo("b")];
    const selected = selectRepos(repos, [{ fullName: "sam/b" }, { fullName: "sam/missing" }, { fullName: "sam/a" }]);
    expect(selected.map((item) => item.name)).toEqual(["b", "a"]);
  });
});

describe("sortReposByQuality", () => {
  it("puts starred repos ahead of unstarred ones", () => {
    const repos = [{ ...repo("plain"), stars: 0 }, { ...repo("popular"), stars: 12 }];
    expect(sortReposByQuality(repos).map((item) => item.name)).toEqual(["popular", "plain"]);
  });

  it("uses real commit count when stars are equal", () => {
    const repos = [
      { ...repo("quiet"), stars: 0, commits: 3 },
      { ...repo("workhorse"), stars: 0, commits: 159 },
      { ...repo("medium"), stars: 0, commits: 40 },
    ];
    expect(sortReposByQuality(repos).map((item) => item.name)).toEqual(["workhorse", "medium", "quiet"]);
  });

  it("breaks zero-star ties by completeness, not recency", () => {
    const empty = { ...repo("empty"), description: null, topics: [], language: null, homepage: null };
    const bare = { ...repo("bare"), description: null, topics: [] };
    const complete = repo("complete", "https://complete.dev");
    expect(sortReposByQuality([empty, bare, complete]).map((item) => item.name)).toEqual(["complete", "bare", "empty"]);
  });

  it("does not mutate the input", () => {
    const repos = [repo("a"), repo("b", "https://b.dev")];
    sortReposByQuality(repos);
    expect(repos.map((item) => item.name)).toEqual(["a", "b"]);
  });
});

describe("partitionRepos", () => {
  it("keeps only real-looking projects for the recommended list", () => {
    const learning = { ...repo("react-learning"), description: null, topics: [], commits: 129 };
    const ship = repo("quickfix-client", "https://quickfix-client.onrender.com");
    const split = partitionRepos([learning, ship]);
    expect(split.recommended.map((item) => item.name)).toEqual(["quickfix-client"]);
    expect(split.other.map((item) => item.name)).toEqual(["react-learning"]);
  });

  it("excludes clones and learning exercises by name", () => {
    expect(isProjectLike({ ...repo("youtube-clone"), description: "A youtube clone", topics: ["react"] } as GitHubRepo)).toBe(false);
    expect(isProjectLike({ ...repo("react-learning"), description: null, topics: [] } as GitHubRepo)).toBe(false);
  });

  it("keeps starred repos even without a description", () => {
    expect(isProjectLike({ ...repo("popular"), stars: 5, description: null } as GitHubRepo)).toBe(true);
  });
});

describe("toProject", () => {
  it("prefers a written story over the GitHub description", () => {
    expect(toProject(repo("a", "https://a.dev"), "I shipped this", 0).story).toBe("I shipped this");
    expect(toProject(repo("a"), undefined, 0).story).toBe("a description");
  });

  it("uses repo metadata when no description or story exists", () => {
    const bare = { ...repo("bare"), description: null };
    expect(toProject(bare, undefined, 0).story).toContain("built in TypeScript");
  });
});

describe("computeStats", () => {
  it("counts live demos and merged PRs", () => {
    const github = {
      heatmap: [0, 1, 2, 0],
      mergedPrs: 3,
      repos: [repo("a"), repo("b")],
    } as GitHubProfileData;
    const projects = [toProject(repo("a", "https://a.dev"), undefined, 0), toProject(repo("b"), undefined, 1)];
    expect(computeStats(github, projects)).toEqual({ activeDays: 2, mergedPrs: 3, liveDemos: 1, repos: 2 });
  });
});
