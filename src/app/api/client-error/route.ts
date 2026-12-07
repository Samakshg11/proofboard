import { NextResponse } from "next/server";
import { z } from "zod";
import { distributedRateLimit } from "@/lib/http";

const schema = z.object({
  message: z.string().min(1).max(500),
  stack: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!(await distributedRateLimit(`client-error:${ip}`, 10))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  console.error("[client-error]", {
    message: parsed.data.message,
    stack: parsed.data.stack?.slice(0, 2000),
  });

  return new Response(null, { status: 204 });
}
