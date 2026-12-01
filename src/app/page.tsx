import Link from "next/link";
import { ArrowRight, Github, Check, ExternalLink } from "lucide-react";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-bg absolute inset-0 opacity-40" />
      <div className="absolute left-1/2 top-[-200px] h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-lime-400/5 blur-3xl" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="mono text-sm font-semibold tracking-tight"><span className="text-accent">◆</span> proofboard</span>
        <a href="https://github.com/samakshg11" target="_blank" rel="noreferrer" className="text-xs text-muted hover:text-text">
          GitHub <ExternalLink size={12} className="inline" />
        </a>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pb-24 pt-20">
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
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-ink hover:opacity-90">
            Build your proof profile <ArrowRight size={16} />
          </Link>
          <Link href="/profile/samakshg11" className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-5 py-3 text-sm font-medium hover:border-accent">
            See an example <Github size={16} />
          </Link>
          <Link href="/explore" className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-5 py-3 text-sm font-medium hover:border-accent">
            Explore builders <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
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
