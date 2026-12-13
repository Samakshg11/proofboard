import { describe, expect, it } from "vitest";
import { computeStats, finalScore, hardExcludeReason, isProjectLike, partitionRepos, scoreRepo, selectRepos, selectTopN, sortReposByQuality, toProject } from "./transform";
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

  it("keeps every curated pin, including case differences and missing repos", () => {
    const repos = [repo("a"), repo("b")];
    const selected = selectRepos(repos, [
      { fullName: "sam/b" },
      { fullName: "sam/missing" },
      { fullName: "SAM/A" },
    ]);
    expect(selected.map((item) => item.name)).toEqual(["b", "missing", "a"]);
    expect(selected[1].htmlUrl).toBe("https://github.com/sam/missing");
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
  it("recommends original repos even when GitHub has no description", () => {
    const learning = { ...repo("react-learning"), description: null, topics: [], commits: 129 };
    const ship = repo("quickfix-client", "https://quickfix-client.onrender.com");
    const split = partitionRepos([learning, ship]);
    expect(split.recommended.map((item) => item.name)).toEqual(["react-learning", "quickfix-client"]);
    expect(split.other).toEqual([]);
  });

  it("never recommends forks as shipped work", () => {
    const fork = { ...repo("univibecode", "https://univibecode.dev"), fork: true, stars: 1, topics: ["python"] };
    const original = repo("proofboard", "https://proofboard.dev");
    const split = partitionRepos([fork, original]);
    expect(split.recommended.map((item) => item.name)).toEqual(["proofboard"]);
    expect(split.other.map((item) => item.name)).toEqual(["univibecode"]);
  });

  it("still treats named clones as choosable projects", () => {
    expect(isProjectLike({ ...repo("youtube-clone"), description: "A youtube clone", topics: ["react"] } as GitHubRepo)).toBe(true);
    expect(isProjectLike({ ...repo("react-learning"), description: null, topics: [], commits: 129 } as GitHubRepo)).toBe(true);
  });

  it("rejects empty forks without attributed commits", () => {
    const emptyFork = { ...repo("fork"), fork: true, commits: 0, description: null, topics: [], stars: 0 };
    expect(isProjectLike(emptyFork as GitHubRepo)).toBe(false);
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

describe("hardExcludeReason", () => {
  it("rejects forks with fewer than five attributed commits", () => {
    expect(hardExcludeReason({ ...repo("forky"), fork: true, commits: 2 })).toBe("fork with fewer than 5 commits attributed to the user");
  });

  it("allows real forks that contributed meaningfully", () => {
    expect(hardExcludeReason({ ...repo("forky"), fork: true, commits: 9 })).toBeNull();
  });

  it("rejects repos without authored commits", () => {
    expect(hardExcludeReason({ ...repo("quiet"), commits: 0 })).toBe("no commits authored in the last year");
  });

  it("rejects archived repositories", () => {
    expect(hardExcludeReason({ ...repo("old"), archived: true })).toBe("archived repository");
  });

  it("rejects learning exercises by name", () => {
    expect(hardExcludeReason({ ...repo("react-learning"), description: null, topics: [], commits: 129 })).toBe("tutorial or learning-project name");
  });
});

describe("scoreRepo", () => {
  it("is deterministic for identical input", () => {
    expect(scoreRepo(repo("a"))).toEqual(scoreRepo(repo("a")));
  });

  it("scores only signals that come from real data", () => {
    const scored = scoreRepo(repo("api-server"));
    expect(scored.breakdown.engineering_depth).toBeGreaterThan(0);
    expect(scored.evidence.length).toBeGreaterThan(0);
  });
});

describe("finalScore", () => {
  it("stays deterministic and within bounds without an LLM", () => {
    expect(finalScore(repo("a"), undefined)).toBe(finalScore(repo("a"), undefined));
    expect(finalScore(repo("a"), undefined)).toBeGreaterThanOrEqual(0);
    expect(finalScore(repo("a"), undefined)).toBeLessThanOrEqual(10);
  });

  it("uses the full heuristic when there is no LLM data", () => {
    const b = scoreRepo(repo("a")).breakdown;
    const heuristic = (
      0.35 * (b.engineering_depth / 35) +
      0.25 * (b.code_substance / 25) +
      0.15 * (b.testing / 15) +
      0.1 * (b.docs / 10) +
      0.1 * (b.shipping / 10) +
      0.05 * (b.ownership / 5)
    ) * 10;
    expect(finalScore(repo("a"))).toBeCloseTo(heuristic, 5);
  });

  it("blends a 0–10 LLM average at full 40% weight", () => {
    const b = scoreRepo(repo("a")).breakdown;
    const heuristic = (
      0.35 * (b.engineering_depth / 35) +
      0.25 * (b.code_substance / 25) +
      0.15 * (b.testing / 15) +
      0.1 * (b.docs / 10) +
      0.1 * (b.shipping / 10) +
      0.05 * (b.ownership / 5)
    ) * 10;
    const perfect = { problem_clarity: 10, design_quality: 10, complexity_handled: 10, code_readability: 10, one_line_summary: "Shipped it." };
    expect(finalScore(repo("a"), perfect)).toBeCloseTo(0.6 * heuristic + 0.4 * 10, 5);
    expect(finalScore(repo("a"), { ...perfect, problem_clarity: 2 })).toBeLessThan(finalScore(repo("a"), perfect));
  });
});

describe("selectTopN", () => {
  it("fills the shortlist from the best available repos", () => {
    const learning = { ...repo("react-learning"), description: null, topics: [], commits: 129 };
    const split = selectTopN("sam", [learning, repo("quickfix-client", "https://quickfix-client.onrender.com")], 4);
    expect(split.username).toBe("sam");
    expect(split.selected.map((item) => item.repo)).toEqual(["sam/quickfix-client", "sam/react-learning"]);
    expect(split.rejected).toHaveLength(0);
  });

  it("still returns four picks when every repo shares one category", () => {
    const repos = ["a", "b", "c", "d", "e"].map((name, index) => ({ ...repo(name), commits: (index + 1) * 10 }));
    expect(selectTopN("sam", repos, 4).selected).toHaveLength(4);
  });

  it("recommends four projects for an account with mostly undescribed repos", () => {
    const bare = (name: string, commits: number) => ({ ...repo(name), description: null, topics: [], homepage: null, commits });
    const account = [
      repo("quickfix-client", "https://quickfix-client.onrender.com"),
      repo("proofboard", "https://proofboard-ten.vercel.app"),
      bare("chat-app", 159),
      bare("Portfolio", 136),
      bare("health-monitor", 133),
      bare("react-learning", 129),
      bare("oss-on-ramp", 3),
    ];
    const split = selectTopN("sam", account, 4);
    expect(split.selected).toHaveLength(4);
    expect(split.rejected.find((item) => item.repo === "sam/chat-app")?.reason).toBe("outside the top 4 ranked candidates");
  });

  it("does not let generic undescribed apps outrank presentable work on commits alone", () => {
    const generic = { ...repo("chat-app"), description: null, topics: [], homepage: "https://chat.example", commits: 159 };
    const portfolio = { ...repo("Portfolio"), description: null, topics: [], homepage: "https://portfolio.example", language: "HTML", commits: 136 };
    const split = selectTopN("sam", [generic, portfolio], 1);
    expect(split.selected[0]?.repo).toBe("sam/Portfolio");
  });

  it("produces the same shortlist for the same input", () => {
    const repos = ["a", "b", "c", "d", "e"].map((name) => repo(name));
    const first = selectTopN("sam", repos, 2);
    const second = selectTopN("sam", repos, 2);
    expect(first.selected.map((item) => item.repo)).toEqual(second.selected.map((item) => item.repo));
    expect(first.selected.map((item) => item.score)).toEqual(second.selected.map((item) => item.score));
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
    expect(computeStats(github, projects)).toEqual({ activeDays: 2, mergedPrs: 3, liveDemos: 1, contributions: 0, repos: 2 });
  });
});
