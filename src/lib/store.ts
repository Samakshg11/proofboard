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
// Only serverless production gets the writable /tmp fallback. `vercel env
// pull` puts VERCEL=1 in .env.local, which used to make local `next dev` write
// to /tmp too — saves then vanished on reboot and the editor read a different
// file than the repo's data/ directory.
const useTempStore = process.env.VERCEL === "1" && process.env.NODE_ENV === "production";
const DATA_DIR = useTempStore ? path.join("/tmp", "proofboard-data") : path.join(process.cwd(), "data");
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

const MAX_PINNED = 4;
const FULL_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const repoKey = (fullName: string) => fullName.trim().toLowerCase();

/**
 * Pins arrive from the browser, so they may be duplicated, differently cased
 * than GitHub's canonical `Owner/repo`, or contain junk. Clean them once here
 * and every reader (editor, public profile, directory) gets the same four.
 */
function cleanPinned(pinned: PinnedProject[]): PinnedProject[] {
  const seen = new Set<string>();
  const clean: PinnedProject[] = [];
  for (const item of pinned) {
    const fullName = item.fullName?.trim();
    if (!fullName || !FULL_NAME.test(fullName)) continue;
    const key = repoKey(fullName);
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      fullName,
      story: (item.story ?? "").slice(0, 280),
      demoUrl: item.demoUrl?.trim() || null,
    });
    if (clean.length >= MAX_PINNED) break;
  }
  return clean;
}

function fullNameFromRepoUrl(repoUrl: string | null | undefined): string {
  if (!repoUrl) return "";
  return repoUrl
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/^github\.com\//i, "")
    .replace(/\/+$/, "")
    .trim();
}

type ProjectRow = {
  repoUrl: string | null;
  story: string | null;
  description: string;
  demoUrl: string | null;
};

function pinnedFromRows(rows: ProjectRow[]): PinnedProject[] {
  return cleanPinned(
    rows.map((project) => ({
      fullName: fullNameFromRepoUrl(project.repoUrl),
      story: project.story ?? project.description ?? "",
      demoUrl: project.demoUrl ?? null,
    })),
  );
}

/* ---------- curated proof profiles ---------- */

export async function getSavedProfile(username: string): Promise<SavedProfile | null> {
  if (hasDatabase()) {
    try {
      const user = await prisma.user.findFirst({
        where: { username: { equals: username, mode: "insensitive" } },
        include: {
          projects: {
            where: { pinned: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
      });
      if (!user) return null;
      return {
        username: user.username,
        pinned: pinnedFromRows(user.projects),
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

async function ensureUser(username: string) {
  // GitHub logins are case-insensitive. Find the existing row first so a
  // differently-cased session never creates a second profile.
  const existing = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true, username: true },
  });
  const canonical = existing?.username ?? username.trim().toLowerCase();
  return prisma.user.upsert({
    where: { username: canonical },
    create: { username: canonical, githubId: canonical, name: canonical },
    update: {},
  });
}

export async function saveSavedProfile(username: string, pinned: PinnedProject[]): Promise<SavedProfile> {
  const clean = cleanPinned(pinned);
  const record: SavedProfile = { username, pinned: clean, updatedAt: new Date().toISOString() };

  if (hasDatabase()) {
    const user = await ensureUser(username);

    // Write inside an interactive transaction: this works on Supabase's
    // session pooler and guarantees the profile never ends up half-saved.
    // Bound it so a stuck pooled connection fails loudly instead of hanging.
    await prisma.$transaction(async (tx) => {
      await tx.project.deleteMany({ where: { userId: user.id } });
      if (clean.length) {
        // createdAt is explicit so reads keep the curator's order even when
        // several rows are inserted in the same millisecond.
        const now = Date.now();
        await tx.project.createMany({
          data: clean.map((item, index) => ({
            userId: user.id,
            title: item.fullName.split("/")[1] ?? item.fullName,
            slug: `${item.fullName.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${index}`,
            description: item.story,
            story: item.story,
            demoUrl: item.demoUrl ?? null,
            repoUrl: `https://github.com/${item.fullName}`,
            tags: [],
            pinned: true,
            createdAt: new Date(now + index),
          })),
        });
      }
    }, { maxWait: 5_000, timeout: 10_000 });

    // Read the rows back so a caller can never report success for data that
    // did not actually persist.
    const persisted = await prisma.project.count({ where: { userId: user.id, pinned: true } });
    if (persisted !== clean.length) {
      throw new Error(`Saved ${persisted} of ${clean.length} projects. Please try again.`);
    }
    return { ...record, username: user.username };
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
      }, { maxWait: 3_000, timeout: 5_000 })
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
        include: {
          projects: {
            where: { pinned: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
        orderBy: { username: "asc" },
      });
      if (users.length) {
        return users.map((user) => ({
          username: user.username,
          pinned: pinnedFromRows(user.projects),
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

type ApplicationRow = {
  id: string;
  company: string;
  role: string;
  url: string | null;
  status: string;
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function toApplication(row: ApplicationRow, username: string): Application {
  return {
    id: row.id,
    username,
    company: row.company,
    role: row.role,
    url: row.url,
    status: row.status,
    // The Prisma schema has no note column yet; the UI never reads it.
    note: "",
    deadline: row.deadline ? row.deadline.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseDeadline(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function findUserId(username: string): Promise<string | null> {
  const user = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function listApplications(username: string): Promise<Application[]> {
  if (hasDatabase()) {
    const userId = await findUserId(username);
    if (!userId) return [];
    const rows = await prisma.application.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => toApplication(row, username));
  }
  const all = await readJson<Application[]>(APPLICATIONS_FILE, []);
  return all.filter((item) => normalize(item.username) === normalize(username)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createApplication(
  username: string,
  input: Pick<Application, "company" | "role"> & Partial<Pick<Application, "url" | "deadline" | "note" | "status">>,
): Promise<Application> {
  if (hasDatabase()) {
    const user = await ensureUser(username);
    const row = await prisma.application.create({
      data: {
        userId: user.id,
        company: input.company,
        role: input.role,
        url: input.url ?? null,
        status: input.status ?? "applied",
        deadline: parseDeadline(input.deadline),
      },
    });
    return toApplication(row, user.username);
  }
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
  if (hasDatabase()) {
    const userId = await findUserId(username);
    if (!userId) return null;
    const data: {
      company?: string;
      role?: string;
      url?: string | null;
      status?: string;
      deadline?: Date | null;
    } = {};
    if (patch.company !== undefined) data.company = patch.company;
    if (patch.role !== undefined) data.role = patch.role;
    if (patch.url !== undefined) data.url = patch.url;
    if (patch.status !== undefined) data.status = patch.status;
    if (patch.deadline !== undefined) data.deadline = parseDeadline(patch.deadline);
    if (!Object.keys(data).length) {
      const existing = await prisma.application.findFirst({ where: { id, userId } });
      return existing ? toApplication(existing, username) : null;
    }
    const result = await prisma.application.updateMany({ where: { id, userId }, data });
    if (!result.count) return null;
    const row = await prisma.application.findFirst({ where: { id, userId } });
    return row ? toApplication(row, username) : null;
  }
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
  if (hasDatabase()) {
    const userId = await findUserId(username);
    if (!userId) return false;
    const result = await prisma.application.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }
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
  if (hasDatabase()) {
    try {
      await prisma.profileView.create({
        data: { username: normalize(username), referrer },
      });
      return;
    } catch (error) {
      console.error("[store] database view write failed:", error instanceof Error ? error.message.slice(0, 300) : String(error));
    }
  }
  await withLock(VIEWS_FILE, async () => {
    const all = await readJson<ViewEvent[]>(VIEWS_FILE, []);
    all.push({ username: normalize(username), referrer, createdAt: new Date().toISOString() });
    await writeJson(VIEWS_FILE, all.slice(-2000));
  });
}

export async function getViews(username: string): Promise<ViewEvent[]> {
  if (hasDatabase()) {
    try {
      const rows = await prisma.profileView.findMany({
        where: { username: { equals: normalize(username), mode: "insensitive" } },
        select: { username: true, referrer: true, createdAt: true },
      });
      return rows.map((row) => ({
        username: row.username,
        referrer: row.referrer,
        createdAt: row.createdAt.toISOString(),
      }));
    } catch (error) {
      console.error("[store] database view read failed:", error instanceof Error ? error.message.slice(0, 300) : String(error));
    }
  }
  const all = await readJson<ViewEvent[]>(VIEWS_FILE, []);
  return all.filter((item) => normalize(item.username) === normalize(username));
}
