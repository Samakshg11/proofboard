import { redisEnabled } from "@/lib/redis";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({
    status: "ok",
    store: process.env.DATABASE_URL ? "postgres" : "json",
    github: process.env.GITHUB_TOKEN ? "authenticated" : "unauthenticated",
    oauth: process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET ? "configured" : "disabled",
    redis: redisEnabled() ? "configured" : "local-memory",
    ai: process.env.GEMINI_API_KEY ? "configured" : "deterministic",
    demoLogin: process.env.ALLOW_DEMO_LOGIN === "false" ? "disabled" : "enabled",
    time: new Date().toISOString(),
  });
}
