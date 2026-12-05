import { NextResponse } from "next/server";
import { z } from "zod";
import { getViews, recordView } from "@/lib/store";
import { distributedRateLimit } from "@/lib/http";

const schema = z.object({ username: z.string().min(1).max(39) });
export const runtime = "nodejs";

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username")?.trim();
  if (!username) return NextResponse.json({ error: "Missing username" }, { status: 400 });
  return NextResponse.json({ count: (await getViews(username)).length });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!(await distributedRateLimit(`views:${ip}`, 20))) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  await recordView(parsed.data.username, request.headers.get("referer"));
  return NextResponse.json({ ok: true });
}
