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
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [appsResponse, remindersResponse] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/reminders"),
      ]);
      if (!appsResponse.ok) throw new Error("Could not load applications");
      const data = (await appsResponse.json()) as { applications: Application[] };
      setApplications(data.applications);
      if (remindersResponse.ok) {
        const reminders = (await remindersResponse.json()) as { followUps: Application[] };
        setFollowUps(reminders.followUps.map((item) => item.id));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load applications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (canEdit) void load();
  }, [canEdit]);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!company.trim() || !role.trim() || adding) return;
    setAdding(true);
    setMessage("");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: company.trim(), role: role.trim() }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Could not add application");
      }
      setCompany("");
      setRole("");
      setMessage("Added. Move it to “teardown sent” once you send your proof link.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add application");
    } finally {
      setAdding(false);
    }
  }

  async function changeStatus(id: string, next: string) {
    setMessage("");
    try {
      const response = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      if (!response.ok) throw new Error("Could not update status");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update status");
    }
  }

  async function remove(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    setMessage("");
    try {
      const response = await fetch(`/api/applications?id=${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete application");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete application");
    }
  }

  if (!canEdit) return null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Applications</h2>
        <p className="mt-1 text-sm text-muted">Track proof-first outreach, not just applications.</p>
      </div>

      <form onSubmit={add} className="flex flex-wrap gap-3 rounded-2xl border border-line bg-panel p-5">
        <label className="min-w-[160px] flex-1">
          <span className="sr-only">Company</span>
          <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company" aria-label="Company" className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent" />
        </label>
        <label className="min-w-[160px] flex-1">
          <span className="sr-only">Role</span>
          <input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Role" aria-label="Role" className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent" />
        </label>
        <button disabled={adding} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Add
        </button>
      </form>

      <p aria-live="polite" className="mono min-h-4 text-xs text-muted">{message}</p>
      {loading && <Loader2 size={16} className="animate-spin text-accent" />}

      <div className="space-y-2">
        {applications.map((application) => (
          <div key={application.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-4">
            <div className="min-w-[140px] flex-1">
              <div className="font-medium">{application.company}</div>
              <div className="text-xs text-muted">{application.role}</div>
            </div>
            {followUps.includes(application.id) && <span className="mono rounded-full border border-amber-400/40 px-2 py-1 text-[10px] text-amber-300">follow up</span>}
            <label>
              <span className="sr-only">Status for {application.company}</span>
              <select
                value={application.status}
                onChange={(event) => changeStatus(application.id, event.target.value)}
                className="rounded-lg border border-line bg-ink px-2 py-1.5 text-xs"
              >
                {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            {application.url && <a href={application.url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">open</a>}
            <button
              onClick={() => remove(application.id)}
              onBlur={() => setConfirmId(null)}
              aria-label={confirmId === application.id ? `Confirm delete ${application.company}` : `Delete ${application.company}`}
              className={`text-xs ${confirmId === application.id ? "text-red-400" : "text-muted hover:text-red-400"}`}
            >
              {confirmId === application.id ? "Confirm delete" : <Trash2 size={15} />}
            </button>
          </div>
        ))}
        {!loading && !applications.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">No applications yet. Add your first outreach above.</p>}
      </div>

      <p className="text-xs text-muted">Tip: pair every application with a product teardown, then move it to <span className="text-accent">teardown sent</span>.</p>
      <Link href="/api/logout" className="text-xs text-muted hover:text-accent">Sign out</Link>
    </section>
  );
}
