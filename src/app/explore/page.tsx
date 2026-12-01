import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import { listSavedUsernames } from "@/lib/store";

export const runtime = "nodejs";

export default async function Explore() {
  const usernames = (await listSavedUsernames().catch(() => [])).filter((name) => name !== "samakshg11");
  const profiles = ["samakshg11", ...usernames];

  return (
    <main className="relative min-h-screen">
      <div className="grid-bg absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-5xl px-6 py-14">
        <div className="mono text-xs text-accent">proofboard / directory</div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Explore verified builders</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Proof profiles with live demos, real commits and merged PRs — not self-reported skill lists.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {profiles.map((username) => (
            <Link
              key={username}
              href={`/profile/${username}`}
              className="group rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-accent/60"
            >
              <div className="flex items-center justify-between">
                <span className="mono text-sm font-medium">@{username}</span>
                <ArrowUpRight size={16} className="text-muted group-hover:text-accent" />
              </div>
              <p className="mt-2 text-xs text-muted">Live demos · GitHub activity · curated proof</p>
            </Link>
          ))}
        </div>

        <div className="mono mt-10 flex items-center gap-2 text-[11px] text-muted">
          <Github size={13} /> Profiles are generated from public GitHub data.
        </div>
      </div>
    </main>
  );
}
