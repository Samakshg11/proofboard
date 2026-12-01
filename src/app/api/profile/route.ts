import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchGitHubProfile } from "@/lib/github";
import { getSavedProfile, saveSavedProfile } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username")?.trim() || "samakshg11";

  try {
    const [github, saved] = await Promise.all([
      fetchGitHubProfile(username),
      getSavedProfile(username).catch(() => null),
    ]);

    return NextResponse.json({
      username: github.login,
      name: github.name,
      avatarUrl: github.avatarUrl,
      bio: github.bio,
      location: github.location,
      repos: github.repos,
      mergedPrs: github.mergedPrs,
      heatmap: github.heatmap,
      pinned: saved?.pinned ?? [],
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
    }),
  ),
});

export async function POST(request: Request) {
  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    const saved = await saveSavedProfile(parsed.data.username, parsed.data.pinned);
    return NextResponse.json({ ok: true, saved });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save profile" },
      { status: 500 },
    );
  }
}
