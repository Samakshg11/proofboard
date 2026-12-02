import Link from "next/link";
import { Github } from "lucide-react";
import { listProfiles } from "@/lib/store";
import { DirectoryGrid } from "@/components/DirectoryGrid";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function Explore() {
  const saved = await listProfiles().catch(() => []);

  const byName = new Map<string, { username: string; featured: { name: string; story: string } | null; projectCount: number }>();
  for (const profile of saved) {
    byName.set(profile.username.toLowerCase(), {
      username: profile.username,
      featured: profile.pinned[0]
        ? { name: profile.pinned[0].fullName.split("/")[1] ?? profile.pinned[0].fullName, story: profile.pinned[0].story }
        : null,
      projectCount: profile.pinned.length,
    });
  }
  // The example profile is always visible, even before anyone curates anything.
  if (!byName.has("samakshg11")) {
    byName.set("samakshg11", { username: "samakshg11", featured: { name: "proofboard", story: "Shareable proof-of-work profiles built from live GitHub data." }, projectCount: 4 });
  }

  const entries = [...byName.values()].sort((a, b) => b.projectCount - a.projectCount || a.username.localeCompare(b.username));

  return (
    <main className="relative min-h-screen">
      <div className="grid-bg absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-5xl px-6 py-14">
        <div className="mono text-xs text-accent">proofboard / directory</div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Explore builders</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Proof profiles with live demos, real commits and merged PRs — not self-reported skill lists.
        </p>

        <DirectoryGrid entries={entries} />

        <div className="mono mt-10 flex items-center justify-between gap-3 border-t border-line pt-6 text-[11px] text-muted">
          <span className="inline-flex items-center gap-2"><Github size={13} /> Activity is pulled from public GitHub data.</span>
          <Link href="/dashboard" className="hover:text-accent">Build yours →</Link>
        </div>
      </div>
    </main>
  );
}
