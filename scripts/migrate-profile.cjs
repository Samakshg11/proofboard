const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.log("[migrate] no database url; skipping");
  process.exit(0);
}

const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

async function main() {
  const file = path.join(process.cwd(), "data", "profiles.json");
  if (!fs.existsSync(file)) {
    console.log("[migrate] no profiles.json; skipping");
    return;
  }
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const entries = Object.values(raw || {}).filter(Boolean);

  for (const entry of entries) {
    const username = String(entry.username || "").trim();
    if (!username || !Array.isArray(entry.pinned)) continue;

    const user = await prisma.user.upsert({
      where: { username },
      create: { username, githubId: username, name: username },
      update: {},
    });

    await prisma.project.deleteMany({ where: { userId: user.id } });
    await prisma.project.createMany({
      data: entry.pinned.map((item, index) => {
        const fullName = String(item.fullName || "");
        const name = fullName.split("/").pop() || fullName || `project-${index + 1}`;
        return {
          userId: user.id,
          title: name,
          slug: `${fullName.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "project"}-${index}`,
          description: String(item.story || ""),
          story: String(item.story || ""),
          demoUrl: item.demoUrl || null,
          repoUrl: fullName ? `https://github.com/${fullName}` : null,
          tags: [],
          pinned: true,
        };
      }),
    });
    console.log(`[migrate] ${username}: ${entry.pinned.length} projects`);
  }
}

main()
  .catch((error) => {
    console.error("[migrate] failed:", error instanceof Error ? error.message.slice(0, 300) : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
