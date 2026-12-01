export async function GET() {
  return Response.json({
    status: "ok",
    store: process.env.DATABASE_URL ? "postgres" : "json",
    github: process.env.GITHUB_TOKEN ? "authenticated" : "unauthenticated",
    time: new Date().toISOString(),
  });
}
