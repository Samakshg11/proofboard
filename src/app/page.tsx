import Link from "next/link";
import { ArrowRight, Github, Check, ExternalLink, AlertCircle } from "lucide-react";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { HEATMAP_DAYS } from "@/lib/activity";

const errors: Record<string, string> = {
  "oauth-not-configured": "GitHub sign-in is not configured on this deployment. Use the demo button below to try ProofBoard.",
  "oauth-state": "The sign-in link expired. Please try again.",
  "oauth-failed": "GitHub sign-in failed. Please try again or use the demo button.",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? errors[error] ?? "Something went wrong during sign-in. Please try again." : null;
  const demoEnabled = process.env.ALLOW_DEMO_LOGIN !== "false";

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-bg absolute inset-0 opacity-40" />
      <div className="absolute left-1/2 top-[-200px] h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-lime-400/5 blur-3xl" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="mono text-sm font-semibold tracking-tight"><span className="text-accent">◆</span> proofboard</Link>
        <nav className="flex items-center gap-5 text-xs text-muted">
          <Link href="/explore" className="hover:text-accent">Explore</Link>
          <Link href="/dashboard" className="hover:text-accent">Editor</Link>
          <a href="https://github.com/Samakshg11/proofboard" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
            GitHub <ExternalLink size={12} />
          </a>
        </nav>
      </header>

      {message && (
        <div className="relative mx-auto mt-2 max-w-6xl px-6">
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
            <AlertCircle size={16} className="mt-0.5 shrink-0" /> {message}
          </div>
        </div>
      )}

      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-16">
        <div className="mono mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[11px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> proof, not claims
        </div>

        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
          Your resume says you built it.
          <br />
          <span className="text-accent">This shows it.</span>
        </h1>

        <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted">
          One link that pulls your live apps, real commits and merged PRs from GitHub — so a founder can see what you can build in 10 seconds.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href={demoEnabled ? "/api/demo-login?username=samakshg11" : "/dashboard"} className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-ink hover:opacity-90">
            Build your proof profile <ArrowRight size={16} />
          </Link>
          <Link href="/profile/samakshg11" className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-5 py-3 text-sm font-medium hover:border-accent">
            See a live example <Github size={16} />
          </Link>
          <Link href="/explore" className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-5 py-3 text-sm font-medium hover:border-accent">
            Explore builders <ArrowRight size={16} />
          </Link>
        </div>
        <p className="mono mt-3 text-[11px] text-muted">No signup needed — the demo opens an editor you can play with instantly.</p>

        <div className="mt-14 overflow-hidden rounded-2xl border border-line bg-panel/70 shadow-2xl shadow-black/40">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <span className="h-2 w-2 rounded-full bg-red-400/60" />
            <span className="h-2 w-2 rounded-full bg-amber-400/60" />
            <span className="h-2 w-2 rounded-full bg-accent/60" />
            <span className="mono ml-2 text-[10px] text-muted">proofboard.dev/@you</span>
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-[1.3fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl border border-line bg-panel-2" />
                <div>
                  <div className="h-3 w-32 rounded bg-panel-2" />
                  <div className="mono mt-2 text-[10px] text-accent">@yourname</div>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-4 gap-2">
                {[["active days", "148"], ["merged PRs", "12"], ["live demos", "4"], ["repos", "21"]].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-line bg-ink p-3">
                    <div className="mono text-lg font-semibold">{value}</div>
                    <div className="mono mt-1 text-[8px] uppercase tracking-wider text-muted">{label}</div>
                  </div>
                ))}
              </div>
              <p className="mono mt-4 text-[10px] text-muted">Live GitHub activity, last 12 months</p>
              <div className="mt-2"><ActivityHeatmap days={Array.from({ length: HEATMAP_DAYS }, (_, i) => (i % 7 === 0 ? 0 : (i * 7) % 5))} label="Example activity" /></div>
            </div>
            <div className="space-y-2">
              {[["shipped", "A dashboard founders actually open", "TypeScript · Next.js"], ["proof", "From commits to a link you can send", "React · API"], ["signal", "Real activity, not skill lists", "Node · GraphQL"]].map(([title, story, stack]) => (
                <div key={title} className="rounded-xl border border-line bg-ink p-3">
                  <div className="mono text-xs text-accent">◆ {title}</div>
                  <p className="mt-1 text-xs text-text">{story}</p>
                  <p className="mono mt-1 text-[9px] text-muted">{stack}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["Live demos", "Every project opens — not just a repo link."],
            ["Verified activity", "Commits and PRs pulled from GitHub, not typed in."],
            ["One shareable link", "Send it to a founder instead of a PDF."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-line bg-panel/70 p-5">
              <Check size={16} className="text-accent" />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
