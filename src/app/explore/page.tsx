import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import { listProfiles } from "@/lib/store";
import { DirectoryGrid } from "@/components/DirectoryGrid";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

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
    <>
      <SiteHeader />
      <main className="relative flex-1">
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[460px]" />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Directory</p>
            <h1 className="fade-up mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Explore builders</h1>
            <p className="fade-up stagger-1 mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-muted">
              Proof profiles with live demos, real commits and merged PRs — not self-reported skill lists.
            </p>
          </div>

          <DirectoryGrid entries={entries} />

          <Reveal className="mt-16">
            <div className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.13] pt-6 text-[13px] text-faint sm:flex-row">
              <span className="inline-flex items-center gap-2">
                <Github size={13} /> Activity is pulled from public GitHub data.
              </span>
              <Link href="/dashboard" className="inline-flex items-center gap-1 text-muted transition-colors hover:text-text">
                Build yours <ArrowUpRight size={12} />
              </Link>
            </div>
          </Reveal>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
