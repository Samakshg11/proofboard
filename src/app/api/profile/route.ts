import { NextResponse } from "next/server";
import { z } from "zod";
import { scoreReposWithLlm } from "@/lib/ai";
import { fetchGitHubProfile } from "@/lib/github";
import { cachedJson, rateLimit } from "@/lib/http";
import { sessionUserFromRequest } from "@/lib/session";
import { getSavedProfile, saveSavedProfile } from "@/lib/store";
import { hardExcludeReason, selectTopN } from "@/lib/transform";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`profile:${ip}`, 60)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const username = new URL(request.url).searchParams.get("username")?.trim() || "samakshg11";

  try {
    const [github, saved] = await Promise.all([
      fetchGitHubProfile(username),
      getSavedProfile(username).catch(() => null),
    ]);

    // Only score candidates that already passed the hard exclusions, and cap
    // the prompt so the optional LLM step stays cheap and bounded.
    const candidates = github.repos
      .filter((repo) => !hardExcludeReason(repo))
      .slice(0, 8)
      .map((repo) => ({
        fullName: repo.fullName,
        name: repo.name,
        description: repo.description,
        language: repo.language,
        topics: repo.topics,
        commits: repo.commits,
      }));
    const llmScores = await scoreReposWithLlm(candidates);
    const selections = selectTopN(github.login, github.repos, 4, llmScores);

    return cachedJson(request, {
      username: github.login,
      name: github.name,
      avatarUrl: github.avatarUrl,
      bio: github.bio,
      location: github.location,
      repos: github.repos,
      publicRepoCount: github.publicRepoCount,
      mergedPrs: github.mergedPrs,
      heatmap: github.heatmap,
      heatmapCounts: github.heatmapCounts,
      source: github.source,
      pinned: saved?.pinned ?? [],
      selections,
      llmRefined: Object.keys(llmScores).length > 0,
      rejected: selections.rejected,
      warnings: selections.warnings,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load profile" },
      { status: 404 },
    );
  }
}

const saveSchema = z.object({
  username: z.string().min(1).max(39),
  pinned: z.array(
    z.object({
      fullName: z.string().min(1).max(100),
      story: z.string().max(280),
      demoUrl: z.string().url().max(300).optional().nullable(),
    }),
  ),
});

export async function POST(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  // The store and the editor are case-insensitive; the write guard must be too.
  if (parsed.data.username.trim().toLowerCase() !== user.trim().toLowerCase()) {
    return NextResponse.json({ error: "You can only edit your own profile" }, { status: 403 });
  }

  const saved = await saveSavedProfile(user, parsed.data.pinned);
  return NextResponse.json({ ok: true, saved });
}
