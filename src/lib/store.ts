import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

export type PinnedProject = {
  fullName: string;
  story: string;
};

export type SavedProfile = {
  username: string;
  pinned: PinnedProject[];
  updatedAt: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "profiles.json");

async function readAll(): Promise<Record<string, SavedProfile>> {
  try {
    const raw = await readFile(FILE, "utf8");
    return JSON.parse(raw) as Record<string, SavedProfile>;
  } catch {
    return {};
  }
}

async function writeAll(data: Record<string, SavedProfile>) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(data, null, 2), "utf8");
}

export async function getSavedProfile(username: string): Promise<SavedProfile | null> {
  if (process.env.DATABASE_URL) {
    try {
      const user = await prisma.user.findUnique({
        where: { username },
        include: { projects: { where: { pinned: true }, orderBy: { createdAt: "asc" } } },
      });
      if (!user) return null;
      return {
        username: user.username,
        pinned: user.projects.map((project) => ({
          fullName: project.repoUrl?.replace("https://github.com/", "") ?? "",
          story: project.story ?? project.description ?? "",
        })),
        updatedAt: user.updatedAt.toISOString(),
      };
    } catch {
      // Fall back to file store if the DB is unreachable.
    }
  }

  const all = await readAll();
  return all[username] ?? null;
}

export async function saveSavedProfile(
  username: string,
  pinned: PinnedProject[],
): Promise<SavedProfile> {
  const record: SavedProfile = {
    username,
    pinned,
    updatedAt: new Date().toISOString(),
  };

  if (process.env.DATABASE_URL) {
    try {
      const user = await prisma.user.upsert({
        where: { username },
        create: { username, githubId: username, name: username },
        update: {},
      });
      await prisma.project.deleteMany({ where: { userId: user.id } });
      await prisma.project.createMany({
        data: pinned.map((item, index) => ({
          userId: user.id,
          title: item.fullName.split("/")[1] ?? item.fullName,
          slug: `${item.fullName.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${index}`,
          description: item.story,
          story: item.story,
          repoUrl: `https://github.com/${item.fullName}`,
          tags: [],
          pinned: true,
        })),
      });
      return record;
    } catch {
      // Fall back to file store if the DB is unreachable.
    }
  }

  const all = await readAll();
  all[username] = record;
  await writeAll(all);
  return record;
}
