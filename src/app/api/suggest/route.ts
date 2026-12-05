import { NextResponse } from "next/server";
import { z } from "zod";
import { suggestStory } from "@/lib/ai";
import { distributedRateLimit } from "@/lib/http";
import { sessionUserFromRequest } from "@/lib/session";

const schema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(400).optional().nullable(),
  language: z.string().max(60).optional().nullable(),
});

export async function POST(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await distributedRateLimit(`ai:${user}`, 20))) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const result = await suggestStory({
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    language: parsed.data.language ?? null,
  });
  return NextResponse.json(result);
}
