import { describe, expect, it } from "vitest";
import { computeStats, selectRepos, toProject } from "./transform";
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
