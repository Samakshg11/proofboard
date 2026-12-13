import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchGitHubProfile, invalidateGitHubProfile } from "@/lib/github";
import { cachedJson, distributedRateLimit } from "@/lib/http";
import { getSavedProfile, saveSavedProfile } from "@/lib/store";
import { selectTopN } from "@/lib/transform";
import { redisDelete, redisGet, redisSet } from "@/lib/redis";

export const runtime = "nodejs";

const responseCache = new Map<string, { body: object; expires: number }>();
const CACHE_VERSION = "v10";
const RESPONSE_CACHE_MS = 60_000;

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!(await distributedRateLimit(`profile:${ip}`, 60))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const username = new URL(request.url).searchParams.get("username")?.trim();
  if (!username || !/^[A-Za-z0-9-]{1,39}$/.test(username)) {
    return NextResponse.json({ error: "A valid GitHub username is required" }, { status: 400 });
  }
  const cacheKey = username.toLowerCase();

  // Saved projects are tiny and change on every save, so always read them
  // fresh. GitHub data can be cached; the curator's pins never are.
  const withFreshPins = async (body: object) => {
    const saved = await getSavedProfile(username).catch(() => null);
    return { ...body, pinned: saved?.pinned ?? [] };
  };

  const cached = responseCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cachedJson(request, await withFreshPins(cached.body), 60);
  const shared = await redisGet<object>(`proofboard:profile:${CACHE_VERSION}:${cacheKey}`);
  if (shared) {
    responseCache.set(cacheKey, { body: shared, expires: Date.now() + RESPONSE_CACHE_MS });
    return cachedJson(request, await withFreshPins(shared), 60);
  }

  try {
    const [github, saved] = await Promise.all([
      fetchGitHubProfile(username),
      getSavedProfile(username).catch(() => null),
    ]);

    // Deterministic ranking stays on the request path. AI suggestions remain
    // opt-in per project, so a profile never waits on an external model.
    const selections = selectTopN(github.login, github.repos, 4, {});

    const body = {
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
      contributions: github.contributions,
      activitySource: github.activitySource,
      source: github.source,
      pinned: saved?.pinned ?? [],
      selections,
      llmRefined: false,
      rejected: selections.rejected,
      warnings: selections.warnings,
    };
    responseCache.set(cacheKey, { body, expires: Date.now() + RESPONSE_CACHE_MS });
    await redisSet(`proofboard:profile:${CACHE_VERSION}:${cacheKey}`, body, 60);
    return cachedJson(request, body);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load profile" },
      { status: 404 },
    );
  }
}

const saveSchema = z.object({
  username: z.string().trim().regex(/^[A-Za-z0-9-]{1,39}$/, "Enter a valid GitHub username"),
  pinned: z
    .array(
      z.object({
        fullName: z
          .string()
          .min(3)
          .max(100)
          .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, "Use the Owner/repo name"),
        story: z.string().max(280),
        demoUrl: z.string().url().max(300).optional().nullable(),
      }),
    )
    .max(4, "Choose up to four projects"),
});

/** The same repo can arrive twice with different casing after a re-save. */
function dedupePinned(
  pinned: { fullName: string; story: string; demoUrl?: string | null }[],
) {
  const seen = new Set<string>();
  return pinned.flatMap((item) => {
    const fullName = item.fullName.trim();
    const key = fullName.toLowerCase();
    if (seen.has(key)) return [];
    seen.add(key);
    return [{
      fullName,
      story: item.story.trim().slice(0, 280),
      demoUrl: item.demoUrl?.trim() || null,
    }];
  });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!(await distributedRateLimit(`profile-save:${ip}`, 30))) {
    return NextResponse.json({ error: "Too many saves. Please try again shortly." }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const parsed = saveSchema.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid payload";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const username = parsed.data.username.trim();
  const usernameKey = username.toLowerCase();
  // A public curator can only pin repositories belonging to the username
  // being edited. This keeps the no-login flow safe from arbitrary repo links.
  if (parsed.data.pinned.some((item) => item.fullName.split("/")[0].toLowerCase() !== usernameKey)) {
    return NextResponse.json({ error: "Choose projects owned by this GitHub username" }, { status: 400 });
  }

  const pinned = dedupePinned(parsed.data.pinned);
  if (pinned.length !== parsed.data.pinned.length) {
    return NextResponse.json(
      { error: "Each project can only be selected once. Refresh and try again." },
      { status: 400 },
    );
  }

  try {
    const saved = await saveSavedProfile(username, pinned);
    const cacheKey = usernameKey;
    responseCache.delete(cacheKey);
    await Promise.all([
      invalidateGitHubProfile(username),
      redisDelete(`proofboard:profile:${CACHE_VERSION}:${cacheKey}`),
    ]);
    return NextResponse.json({ ok: true, saved });
  } catch (error) {
    // A failed save must be visible. Never answer ok:true for data that did
    // not persist, and never leave the editor guessing.
    const message = error instanceof Error ? error.message : "Could not save your profile";
    console.error("[profile] save failed:", message.slice(0, 400));
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
