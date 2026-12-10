import { prisma } from "@/lib/db";
import { redisEnabled, redisPing, redisStatus } from "@/lib/redis";
import { probeStoreWrite } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const configured = Boolean(process.env.DATABASE_URL || process.env.DIRECT_URL);
  let database = configured ? "configured" : "not-configured";
  if (configured) {
    try {
      await prisma.user.findFirst({ select: { id: true } });
      database = "connected";
    } catch (error) {
      database = "error";
      console.error("[health] database check failed:", error instanceof Error ? error.message.slice(0, 300) : String(error));
    }
  }

  const deep = new URL(request.url).searchParams.get("deep") === "1";
  const write = deep ? await probeStoreWrite() : undefined;

  return Response.json({
    status: "ok",
    store: configured ? "postgres" : "json",
    database,
    ...(deep ? { write } : {}),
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
