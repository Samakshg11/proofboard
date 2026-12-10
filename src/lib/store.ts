import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

export type PinnedProject = { fullName: string; story: string; demoUrl?: string | null };
export type SavedProfile = { username: string; pinned: PinnedProject[]; updatedAt: string };

export type Application = {
  id: string;
  username: string;
  company: string;
  role: string;
  url: string | null;
  status: string;
  deadline: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type ViewEvent = { username: string; createdAt: string; referrer: string | null };

const hasDatabase = () => Boolean(process.env.DATABASE_URL || process.env.DIRECT_URL);
const DATA_DIR = process.env.VERCEL ? path.join("/tmp", "proofboard-data") : path.join(process.cwd(), "data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");
const APPLICATIONS_FILE = path.join(DATA_DIR, "applications.json");
const VIEWS_FILE = path.join(DATA_DIR, "views.json");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

// Serialize writes per file so simultaneous saves during a live demo cannot
// interleave a read-modify-write cycle and lose data.
const locks = new Map<string, Promise<unknown>>();

async function withLock<T>(file: string, work: () => Promise<T>): Promise<T> {
  const previous = locks.get(file) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  locks.set(file, gate);
  await previous;
  try {
    return await work();
  } finally {
    release();
    if (locks.get(file) === gate) locks.delete(file);
  }
}

async function writeJson<T>(file: string, value: T) {
  await mkdir(DATA_DIR, { recursive: true });
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2), "utf8");
  const { rename } = await import("node:fs/promises");
  await rename(temp, file);
}

const normalize = (username: string) => username.trim().toLowerCase();

/* ---------- curated proof profiles ---------- */

export async function getSavedProfile(username: string): Promise<SavedProfile | null> {
  if (hasDatabase()) {
    try {
      const user = await prisma.user.findFirst({
        where: { username: { equals: username, mode: "insensitive" } },
        include: { projects: { where: { pinned: true }, orderBy: { createdAt: "asc" } } },
      });
      if (!user) return null;
      return {
        username: user.username,
        pinned: user.projects.map((project) => ({
          fullName: project.repoUrl?.replace("https://github.com/", "") ?? "",
          story: project.story ?? project.description ?? "",
          demoUrl: project.demoUrl ?? null,
        })),
        updatedAt: user.updatedAt.toISOString(),
      };
    } catch (error) {
      console.error("[store] database read failed, using snapshot:", error instanceof Error ? error.message.slice(0, 300) : String(error));
    }
  }
  const all = await readJson<Record<string, SavedProfile>>(PROFILES_FILE, {});
  const key = Object.keys(all).find((item) => normalize(item) === normalize(username));
  return key ? all[key] : null;
}

export async function saveSavedProfile(username: string, pinned: PinnedProject[]): Promise<SavedProfile> {
  const record: SavedProfile = { username, pinned, updatedAt: new Date().toISOString() };

  if (hasDatabase()) {
    // GitHub logins are case-insensitive. Find the existing row first so a
    // differently-cased session never creates a second profile.
    const existing = await prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" } },
      select: { id: true, username: true },
    });
    const canonical = existing?.username ?? username.trim().toLowerCase();
    const user = await prisma.user.upsert({
      where: { username: canonical },
      create: { username: canonical, githubId: canonical, name: canonical },
      update: {},
    });

    // Write inside an interactive transaction: this works on Supabase's
    // session pooler and guarantees the profile never ends up half-saved.
    await prisma.$transaction(async (tx) => {
      await tx.project.deleteMany({ where: { userId: user.id } });
      if (pinned.length) {
        await tx.project.createMany({
          data: pinned.map((item, index) => ({
            userId: user.id,
            title: item.fullName.split("/")[1] ?? item.fullName,
            slug: `${item.fullName.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${index}`,
            description: item.story,
            story: item.story,
            demoUrl: item.demoUrl ?? null,
            repoUrl: `https://github.com/${item.fullName}`,
            tags: [],
            pinned: true,
          })),
        });
      }
    });

    // Read the rows back so a caller can never report success for data that
    // did not actually persist.
    const persisted = await prisma.project.count({ where: { userId: user.id, pinned: true } });
    if (persisted !== pinned.length) {
      throw new Error(`Saved ${persisted} of ${pinned.length} projects. Please try again.`);
    }
    return { ...record, pinned };
  }

  return withLock(PROFILES_FILE, async () => {
    const all = await readJson<Record<string, SavedProfile>>(PROFILES_FILE, {});
    const existing = Object.keys(all).find((item) => normalize(item) === normalize(username));
    if (existing && existing !== username) delete all[existing];
    all[username] = record;
    await writeJson(PROFILES_FILE, all);
    return record;
  });
}

/**
 * Exercises the exact write path the editor uses (user upsert + project
 * replace) and rolls the whole thing back. Used by /api/health?deep=1 so a
 * broken database write shows up before a person loses their selections.
 */
export async function probeStoreWrite(): Promise<string> {
  if (!hasDatabase()) return "no-database";
  try {
    await prisma
      .$transaction(async (tx) => {
        const user = await tx.user.upsert({
          where: { username: "proofboard-healthcheck" },
          create: { username: "proofboard-healthcheck", githubId: "proofboard-healthcheck", name: "Health check" },
          update: {},
        });
        await tx.project.deleteMany({ where: { userId: user.id } });
        await tx.project.createMany({
          data: [
            {
              userId: user.id,
              title: "healthcheck",
              slug: "healthcheck-0",
              description: "rollback probe",
              story: "rollback probe",
              demoUrl: null,
              repoUrl: "https://github.com/proofboard/healthcheck",
              tags: [],
              pinned: true,
            },
          ],
        });
        throw new Error("proofboard-probe-rollback");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.message === "proofboard-probe-rollback") return;
        throw error;
      });
    return "ok";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[store] write probe failed:", message.slice(0, 400));
    return `error: ${message.slice(0, 200)}`;
  }
}

export async function listSavedUsernames(): Promise<string[]> {
  if (hasDatabase()) {
    try {
      const users = await prisma.user.findMany({ select: { username: true }, orderBy: { username: "asc" } });
      if (users.length) return users.map((user) => user.username);
    } catch {
      // Fall back to file store.
    }
  }
  const all = await readJson<Record<string, SavedProfile>>(PROFILES_FILE, {});
  return Object.keys(all);
}

export async function listProfiles(): Promise<SavedProfile[]> {
  if (hasDatabase()) {
    try {
      const users = await prisma.user.findMany({
        include: { projects: { where: { pinned: true }, orderBy: { createdAt: "asc" } } },
        orderBy: { username: "asc" },
      });
      if (users.length) {
        return users.map((user) => ({
          username: user.username,
          pinned: user.projects.map((project) => ({
            fullName: project.repoUrl?.replace("https://github.com/", "") ?? "",
            story: project.story ?? project.description ?? "",
          })),
          updatedAt: user.updatedAt.toISOString(),
        }));
      }
    } catch {
      // Fall back to file store.
    }
  }
  const all = await readJson<Record<string, SavedProfile>>(PROFILES_FILE, {});
  return Object.values(all);
}

/* ---------- applications ---------- */

export async function listApplications(username: string): Promise<Application[]> {
  const all = await readJson<Application[]>(APPLICATIONS_FILE, []);
  return all.filter((item) => normalize(item.username) === normalize(username)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createApplication(
  username: string,
  input: Pick<Application, "company" | "role"> & Partial<Pick<Application, "url" | "deadline" | "note" | "status">>,
): Promise<Application> {
  const now = new Date().toISOString();
  const record: Application = {
    id: randomUUID(),
    username,
    company: input.company,
    role: input.role,
    url: input.url ?? null,
    status: input.status ?? "applied",
    deadline: input.deadline ?? null,
    note: input.note ?? "",
    createdAt: now,
    updatedAt: now,
  };
  return withLock(APPLICATIONS_FILE, async () => {
    const all = await readJson<Application[]>(APPLICATIONS_FILE, []);
    all.push(record);
    await writeJson(APPLICATIONS_FILE, all);
    return record;
  });
}

export async function updateApplication(
  username: string,
  id: string,
  patch: Partial<Pick<Application, "company" | "role" | "url" | "status" | "deadline" | "note">>,
): Promise<Application | null> {
  return withLock(APPLICATIONS_FILE, async () => {
    const all = await readJson<Application[]>(APPLICATIONS_FILE, []);
    const index = all.findIndex((item) => item.id === id && normalize(item.username) === normalize(username));
    if (index === -1) return null;
    const updated = { ...all[index], ...patch, updatedAt: new Date().toISOString() };
    all[index] = updated;
    await writeJson(APPLICATIONS_FILE, all);
    return updated;
  });
}

export async function deleteApplication(username: string, id: string): Promise<boolean> {
  return withLock(APPLICATIONS_FILE, async () => {
    const all = await readJson<Application[]>(APPLICATIONS_FILE, []);
    const next = all.filter((item) => !(item.id === id && normalize(item.username) === normalize(username)));
    if (next.length === all.length) return false;
    await writeJson(APPLICATIONS_FILE, next);
    return true;
  });
}

/* ---------- profile views ---------- */

export async function recordView(username: string, referrer: string | null): Promise<void> {
  await withLock(VIEWS_FILE, async () => {
    const all = await readJson<ViewEvent[]>(VIEWS_FILE, []);
    all.push({ username: normalize(username), referrer, createdAt: new Date().toISOString() });
    await writeJson(VIEWS_FILE, all.slice(-2000));
  });
}

export async function getViews(username: string): Promise<ViewEvent[]> {
  const all = await readJson<ViewEvent[]>(VIEWS_FILE, []);
  return all.filter((item) => normalize(item.username) === normalize(username));
}
