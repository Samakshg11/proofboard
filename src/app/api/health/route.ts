import { prisma } from "@/lib/db";
import { redisEnabled, redisPing, redisStatus } from "@/lib/redis";

export const runtime = "nodejs";

export async function GET() {
  let database = process.env.DATABASE_URL ? "configured" : "not-configured";
  if (process.env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      try {
        await prisma.user.findFirst({ select: { id: true } });
        database = "connected";
      } catch {
        database = "schema-missing";
      }
    } catch (error) {
      database = "error";
      console.error("[health] database check failed:", error instanceof Error ? error.message.slice(0, 300) : String(error));
    }
  }

  return Response.json({
    status: "ok",
    store: process.env.DATABASE_URL ? "postgres" : "json",
    database,
    github: process.env.GITHUB_TOKEN ? "authenticated" : "unauthenticated",
    oauth: process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET ? "configured" : "disabled",
    redis: redisEnabled()
      ? (await redisPing()) ? "connected" : "error"
      : redisStatus() === "invalid"
        ? "invalid-config"
        : "local-memory",
    ai: process.env.GEMINI_API_KEY ? "configured" : "deterministic",
    demoLogin: process.env.ALLOW_DEMO_LOGIN === "false" ? "disabled" : "enabled",
    time: new Date().toISOString(),
  });
}
