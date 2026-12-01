"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Trash2 } from "lucide-react";

type Application = {
  id: string;
  company: string;
  role: string;
  url: string | null;
  status: string;
  deadline: string | null;
  note: string;
  updatedAt: string;
};

const STATUSES = ["applied", "teardown sent", "reply", "interview", "offer", "rejected"];

export function ApplicationsBoard({ canEdit }: { canEdit: boolean }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const [appsResponse, remindersResponse] = await Promise.all([
      fetch("/api/applications"),
      fetch("/api/reminders"),
    ]);
    if (appsResponse.ok) {
      const data = (await appsResponse.json()) as { applications: Application[] };
      setApplications(data.applications);
    }
    if (remindersResponse.ok) {
      const data = (await remindersResponse.json()) as { followUps: Application[] };
      setFollowUps(data.followUps.map((item) => item.id));
    }
    setLoading(false);
  }

  useEffect(() => {
    if (canEdit) void load();
  }, [canEdit]);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!company.trim() || !role.trim()) return;
    await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ company, role }),
    });
    setCompany("");
    setRole("");
    await load();
  }

  async function changeStatus(id: string, next: string) {
    await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: next }),
    });
    await load();
  }

  async function remove(id: string) {
    await fetch(`/api/applications?id=${id}`, { method: "DELETE" });
    await load();
  }

  if (!canEdit) return null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Applications</h2>
        <p className="mt-1 text-sm text-muted">Track proof-first outreach, not just applications.</p>
      </div>

      <form onSubmit={add} className="flex flex-wrap gap-3 rounded-2xl border border-line bg-panel p-5">
        <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company" className="min-w-[160px] flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent" />
        <input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Role" className="min-w-[160px] flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent" />
        <button className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink"><Plus size={15} /> Add</button>
      </form>

      {status && <p className="mono text-xs text-muted">{status}</p>}
      {loading && <Loader2 size={16} className="animate-spin text-accent" />}

      <div className="space-y-2">
        {applications.map((application) => (
          <div key={application.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-4">
            <div className="min-w-[140px] flex-1">
              <div className="font-medium">{application.company}</div>
              <div className="text-xs text-muted">{application.role}</div>
            </div>
            {followUps.includes(application.id) && <span className="mono rounded-full border border-amber-400/40 px-2 py-1 text-[10px] text-amber-300">follow up</span>}
            <select
              value={application.status}
              onChange={(event) => changeStatus(application.id, event.target.value)}
              className="rounded-lg border border-line bg-ink px-2 py-1.5 text-xs"
            >
              {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            {application.url && <a href={application.url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">open</a>}
            <button onClick={() => remove(application.id)} aria-label="Delete" className="text-muted hover:text-red-400"><Trash2 size={15} /></button>
          </div>
        ))}
        {!applications.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">No applications yet.</p>}
      </div>

      <p className="text-xs text-muted">Tip: pair every application with a product teardown, then move it to <span className="text-accent">teardown sent</span>.</p>
      <Link href="/api/logout" className="text-xs text-muted hover:text-accent">Sign out</Link>
    </section>
  );
}
