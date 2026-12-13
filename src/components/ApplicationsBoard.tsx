"use client";

import { useEffect, useState } from "react";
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

const STATUS_STYLE: Record<string, string> = {
  applied: "text-muted",
  "teardown sent": "text-accent",
  reply: "text-sky-300",
  interview: "text-amber-300",
  offer: "text-emerald-300",
  rejected: "text-faint",
};

export function ApplicationsBoard({ canEdit }: { canEdit: boolean }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [authExpired, setAuthExpired] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [appsResponse, remindersResponse] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/reminders"),
      ]);
      if (appsResponse.status === 401 || remindersResponse.status === 401) {
        setAuthExpired(true);
        return;
      }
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
      if (response.status === 401) {
        setAuthExpired(true);
        return;
      }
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
      if (response.status === 401) {
        setAuthExpired(true);
        return;
      }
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
      if (response.status === 401) {
        setAuthExpired(true);
        return;
      }
      if (!response.ok) throw new Error("Could not delete application");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete application");
    }
  }

  if (!canEdit) return null;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight">Applications</h2>
          <p className="mt-1 text-[16px] text-muted">Track proof-first outreach, not just applications.</p>
        </div>
        <span className="label">Pipeline</span>
      </div>

      {authExpired && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[14px] text-amber-200">
          <span>Your session expired. Sign in again to load your applications.</span>
          <a href="/api/auth/github" className="btn btn-primary pressable">Sign in again</a>
        </div>
      )}

      <form onSubmit={add} className="surface mt-5 flex flex-wrap items-center gap-2 p-3">
        <label className="min-w-[140px] flex-1">
          <span className="sr-only">Company</span>
          <input
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            placeholder="Company"
            aria-label="Company"
            className="field"
          />
        </label>
        <label className="min-w-[140px] flex-1">
          <span className="sr-only">Role</span>
          <input
            value={role}
            onChange={(event) => setRole(event.target.value)}
            placeholder="Role"
            aria-label="Role"
            className="field"
          />
        </label>
        <button disabled={adding} className="btn btn-primary pressable">
          {adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Add
        </button>
      </form>

      <p aria-live="polite" className="mono mt-3 min-h-4 text-[14px] text-faint">{message}</p>
      {loading && <Loader2 size={16} className="animate-spin text-accent" />}

      <div className="mt-2">
        {applications.length > 0 && (
          <div className="surface overflow-hidden">
            {applications.map((application) => (
              <div
                key={application.id}
                className="flex flex-wrap items-center gap-3 border-b border-white/[0.15] px-4 py-3 last:border-b-0"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/[0.15] bg-white/[0.13] text-[14px] font-semibold text-text/85">
                  {application.company.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-[140px] flex-1">
                  <div className="text-[16px] font-medium">{application.company}</div>
                  <div className="text-[15px] text-muted">{application.role}</div>
                </div>
                {followUps.includes(application.id) && (
                  <span className="mono rounded-full border border-amber-400/30 px-2 py-0.5 text-[13px] text-amber-300">
                    follow up
                  </span>
                )}
                <label>
                  <span className="sr-only">Status for {application.company}</span>
                  <select
                    value={application.status}
                    onChange={(event) => changeStatus(application.id, event.target.value)}
                    className={`pressable min-h-11 rounded-full border border-white/[0.15] bg-white/[0.07] px-3 text-[14px] outline-none hover:border-white/20 ${STATUS_STYLE[application.status] ?? "text-muted"}`}
                  >
                    {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                {application.url && (
                  <a href={application.url} target="_blank" rel="noreferrer" className="pressable -my-2 inline-flex min-h-11 items-center px-1 text-[14px] text-accent hover:underline">
                    open
                  </a>
                )}
                <button
                  onClick={() => remove(application.id)}
                  onBlur={() => setConfirmId(null)}
                  aria-label={confirmId === application.id ? `Confirm delete ${application.company}` : `Delete ${application.company}`}
                  className={`pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 text-[14px] ${confirmId === application.id ? "text-red-400" : "text-faint hover:text-red-400"}`}
                >
                  {confirmId === application.id ? "Confirm delete" : <Trash2 size={14} />}
                </button>
              </div>
            ))}
          </div>
        )}
        {!loading && !applications.length && (
          <p className="rounded-[20px] border border-dashed border-white/[0.15] p-8 text-center text-[16px] text-faint">
            No applications yet. Add your first outreach above.
          </p>
        )}
      </div>

      <p className="mt-4 text-[15px] text-faint">
        Tip: pair every application with a product teardown, then move it to <span className="text-accent">teardown sent</span>.
      </p>
    </section>
  );
}
