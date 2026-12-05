import { NextResponse } from "next/server";
import { z } from "zod";
import { distributedRateLimit } from "@/lib/http";
import { sessionUserFromRequest } from "@/lib/session";
import { createApplication, deleteApplication, listApplications, updateApplication } from "@/lib/store";

const createSchema = z.object({
  company: z.string().min(1).max(120),
  role: z.string().min(1).max(120),
  url: z.string().url().optional().nullable(),
  status: z.string().max(40).optional(),
  deadline: z.string().optional().nullable(),
  note: z.string().max(1000).optional(),
});

const updateSchema = createSchema.partial().extend({ id: z.string().min(1) });

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  return NextResponse.json({ applications: await listApplications(user) });
}

export async function POST(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await distributedRateLimit(`apps:${user}`, 30))) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  return NextResponse.json({ application: await createApplication(user, parsed.data) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const { id, ...patch } = parsed.data;
  const application = await updateApplication(user, id, patch);
  if (!application) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ application });
}

export async function DELETE(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const removed = await deleteApplication(user, id);
  return NextResponse.json({ ok: removed });
}
