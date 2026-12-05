import Link from "next/link";
import { AlertCircle, ArrowRight, ArrowUpRight, Github, Link2, Activity, Share2, Check, ShieldCheck, Layers3, Eye } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { Reveal } from "@/components/Reveal";
import { HEATMAP_DAYS } from "@/lib/activity";
import { LandingMotion } from "@/components/LandingMotion";

const errors: Record<string, string> = {
  "oauth-not-configured": "GitHub sign-in is not configured on this deployment. Use the demo button below to try ProofBoard.",
  "oauth-state": "The sign-in link expired. Please try again.",
  "oauth-failed": "GitHub sign-in failed. Please try again or use the demo button.",
};

const features = [
  {
    icon: Link2,
    title: "Live demos",
    body: "Every project opens. A working product says more than a repository link ever will.",
  },
  {
    icon: Activity,
    title: "Verified activity",
    body: "Commits and merged pull requests pulled straight from GitHub — never typed in.",
  },
  {
    icon: Share2,
    title: "One shareable link",
    body: "Send a single profile to a founder instead of a PDF that nobody opens.",
  },
];

const steps = [
  { title: "Connect GitHub", body: "Your public work is read once and ranked by what actually shipped." },
  { title: "Curate four projects", body: "Add one honest line to each. Live links are detected automatically." },
  { title: "Send one link", body: "Share it in an application, a DM, or your résumé header. Track who opens it." },
];

const proofSignals = [
  { label: "Live work", title: "Open the product", body: "Every project has a direct path to the thing you actually shipped." },
  { label: "Activity", title: "See the trail", body: "Commits, pull requests and contribution patterns come from GitHub." },
  { label: "Context", title: "Understand the work", body: "One honest line explains the problem, the tradeoff and your part in it." },
];

const proofRows = [
  ["01", "Project", "proofboard", "live demo"],
  ["02", "Repository", "one-link", "source linked"],
  ["03", "Activity", "activity-api", "updated from GitHub"],
];

const faqs = [
  ["Do I need to write a portfolio from scratch?", "No. ProofBoard starts with your public GitHub work and gives you a focused editor for the projects worth showing."],
  ["How many projects should I show?", "Four is the default because a small set of strong projects is easier to open, understand and remember than a repository dump."],
  ["Can I use it without signing in?", "Yes. The demo opens the editor instantly. Sign in with GitHub when you want to save your own profile."],
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? errors[error] ?? "Something went wrong during sign-in. Please try again." : null;
  const demoEnabled = process.env.ALLOW_DEMO_LOGIN !== "false";

  return (
    <>
      <SiteHeader />

       <main className="landing-page relative flex-1 overflow-hidden">
         <LandingMotion />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] page-glow" />

        {message && (
          <div className="relative mx-auto mt-6 max-w-7xl px-6">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-[15px] text-amber-100/90"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" /> {message}
            </div>
          </div>
        )}

        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.9fr)] lg:gap-20">
          <div>
            <div className="fade-up inline-flex items-center gap-2 text-[13px] text-muted">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="mono uppercase tracking-[0.16em]">Proof, not claims</span>
            </div>
            <h1 data-hero-title className="display-heading fade-up stagger-1 mt-7 max-w-[16ch] font-semibold">
              Your résumé says you built it.
              <span className="text-sheen mt-1 block">This shows it.</span>
            </h1>
            <p data-hero-copy className="fade-up stagger-2 mt-7 max-w-xl text-[17px] leading-relaxed text-muted sm:text-lg">
              One link that pulls your live apps, real commits and merged PRs from GitHub — so a founder can see what you can build in ten seconds.
            </p>
            <div data-hero-action className="fade-up stagger-3 mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link href={demoEnabled ? "/api/demo-login?username=samakshg11" : "/dashboard"} className="btn btn-primary px-6 py-3 text-sm">
                Build your proof profile <ArrowRight size={15} />
              </Link>
              <Link href="/profile/samakshg11" className="btn btn-ghost px-6 py-3 text-sm">
                <Github size={15} /> See a live example
              </Link>
            </div>
            <p className="fade-up stagger-3 mt-4 text-[13px] text-faint">No signup needed — the demo opens an editor instantly.</p>
          </div>

          <div data-hero-visual className="fade-up stagger-4 proof-specimen landing-hero-visual">
            <span data-float-card="one" className="landing-float-card landing-float-card-one">LIVE DEMO <b>01</b></span>
            <span data-float-card="two" className="landing-float-card landing-float-card-two">GITHUB VERIFIED <b>✓</b></span>
            <div className="flex items-center justify-between border-b border-white/[0.12] pb-4">
              <div>
                <span className="eyebrow">Public proof profile</span>
                <div className="mono mt-2 text-[13px] text-accent">@samakshg11</div>
              </div>
              <span className="mono text-[11px] text-faint">01 / 04</span>
            </div>
            <div className="mt-6 flex items-end justify-between gap-4">
              <div>
                <div className="text-xl font-semibold">Samaksh Garg</div>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">Full-stack developer shipping real products.</p>
              </div>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-accent/40 text-sm font-semibold text-accent">SG</span>
            </div>
            <div className="mt-7 grid grid-cols-3 border-y border-white/[0.12] py-4">
              {[["148", "active days"], ["12", "merged PRs"], ["4", "live demos"]].map(([value, label]) => (
                <div key={label} className="border-r border-white/[0.1] pl-3 first:pl-0 last:border-0">
                  <div className="mono text-lg font-semibold tabular-nums">{value}</div>
                  <div className="label mt-1 text-[9px]">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-1">
              {["proofboard", "one-link", "activity-api"].map((name, index) => (
                <div key={name} className="proof-row group flex items-center gap-3 border-b border-white/[0.09] py-3">
                  <span className="mono text-[11px] text-faint">0{index + 1}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-accent/80" />
                  <span className="text-sm font-medium">{name}</span>
                  <span className="mono ml-auto text-[10px] text-faint">{index === 0 ? "live demo" : "source linked"}</span>
                  <ArrowUpRight size={13} className="text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between">
              <span className="label text-[10px]">Activity · last 12 months</span>
              <span className="mono text-[11px] text-accent">1,284 contributions</span>
            </div>
            <div className="mt-3">
              <ActivityHeatmap days={Array.from({ length: HEATMAP_DAYS }, (_, i) => (i % 7 === 0 ? 0 : (i * 7) % 5))} label="Example activity" />
            </div>
          </div>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-20">
          <Reveal>
            <div className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.13] bg-white/[0.07] sm:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="bg-ink p-8">
                  <span className="grid h-9 w-9 place-items-center rounded-full border border-white/[0.15] text-muted">
                    <feature.icon size={15} strokeWidth={1.7} />
                  </span>
                  <h2 className="mt-5 text-[17px] font-semibold">{feature.title}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-24">
          <Reveal>
            <div className="grid gap-10 border-y border-white/[0.13] py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-24">
              <div>
                <span className="eyebrow">The proof layer</span>
                <h2 className="mt-4 max-w-lg text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  A better way to be evaluated.
                </h2>
                <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">
                  Hiring teams do not need another list of technologies. They need a fast route from your name to the work, the decisions and the evidence behind it.
                </p>
              </div>
              <div className="divide-y divide-white/[0.12]">
                {proofSignals.map((signal, index) => (
                  <div data-scroll-reveal key={signal.label} className="grid gap-3 py-5 first:pt-0 last:pb-0 sm:grid-cols-[110px_1fr] sm:gap-8">
                    <span className="mono text-[11px] uppercase tracking-[0.16em] text-accent">{signal.label}</span>
                    <div>
                      <h3 className="text-[18px] font-semibold">{signal.title}</h3>
                      <p className="mt-1 max-w-lg text-[15px] leading-relaxed text-muted">{signal.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-24">
          <Reveal>
            <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-20">
              <div>
                <span className="eyebrow">One profile, fully legible</span>
                <h2 className="mt-4 max-w-xl text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  Make the work easy to trust.
                </h2>
                <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-muted">
                  ProofBoard gives a founder the right order: who you are, what you shipped, how it works and whether you keep showing up.
                </p>
                <ul className="mt-8 space-y-3">
                  {["No self-reported skill cloud", "No buried demo links", "No twenty-repository scroll"].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-[15px] text-muted">
                      <Check size={15} className="text-accent" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="surface overflow-hidden p-5 sm:p-7">
                <div className="flex items-center justify-between border-b border-white/[0.12] pb-4">
                  <span className="eyebrow">What a visitor sees</span>
                  <span className="mono text-[11px] text-accent">proofboard.app/@you</span>
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-[0.8fr_1.2fr]">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-full border border-accent/35 text-sm font-semibold text-accent">YO</span>
                      <div>
                        <div className="font-semibold">Your name</div>
                        <div className="mono text-[12px] text-accent">@username</div>
                      </div>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-2">
                      {[["4", "projects"], ["GitHub", "source"]].map(([value, label]) => (
                        <div key={label} className="border border-white/[0.1] p-3">
                          <div className="mono text-sm font-semibold">{value}</div>
                          <div className="label mt-1 text-[9px]">{label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="divide-y divide-white/[0.1] border-y border-white/[0.1]">
                    {proofRows.map(([number, kind, name, state]) => (
                      <div data-proof-row key={number} className="flex items-center gap-3 py-3">
                        <span className="mono text-[11px] text-faint">{number}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{name}</div>
                          <div className="mono mt-0.5 text-[10px] text-faint">{kind} · {state}</div>
                        </div>
                        <ArrowUpRight size={13} className="ml-auto shrink-0 text-accent" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-24">
          <Reveal>
            <div className="surface overflow-hidden">
              <div className="grid gap-0 lg:grid-cols-[0.85fr_1.15fr]">
                <div className="border-b border-white/[0.12] p-6 sm:p-10 lg:border-b-0 lg:border-r">
                  <span className="eyebrow">Evidence, not decoration</span>
                  <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">The details compound.</h2>
                  <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                    A profile feels premium when every small decision removes work for the person reading it.
                  </p>
                </div>
                <div className="grid sm:grid-cols-3">
                  {[
                    [ShieldCheck, "Verified", "Activity comes from GitHub, not a typed claim."],
                    [Layers3, "Curated", "Four strong projects beat an endless archive."],
                    [Eye, "Readable", "The first click gets to the work, not a maze."],
                  ].map(([Icon, title, body]) => (
                    <div key={title as string} className="border-b border-white/[0.1] p-6 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0 sm:p-8">
                      <span className="grid h-9 w-9 place-items-center border border-white/[0.14] text-accent"><Icon size={16} /></span>
                      <h3 className="mt-5 font-semibold">{title as string}</h3>
                      <p className="mt-2 text-[14px] leading-relaxed text-muted">{body as string}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">How it works</span>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Three steps. Ten seconds.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              No forms to fill, no skills to self-report. ProofBoard reads what you already shipped.
            </p>
          </div>

          <ol className="mt-14 grid gap-10 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t border-white/[0.15] pt-6">
                <Reveal delay={index * 90}>
                  <span className="mono text-[13px] text-faint">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 text-[17px] font-semibold">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{step.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-24">
          <Reveal>
            <div className="grid gap-10 border-t border-white/[0.13] pt-14 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
              <div>
                <span className="eyebrow">Questions, answered</span>
                <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Less portfolio theatre. More signal.</h2>
              </div>
              <div className="divide-y divide-white/[0.12]">
                {faqs.map(([question, answer]) => (
                  <details key={question} className="group py-5 first:pt-0 last:pb-0">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium">
                      {question}
                      <span className="mono text-xl text-accent transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        <section className="relative mx-auto max-w-7xl px-6 pb-24">
          <Reveal>
            <div className="surface top-sheen overflow-hidden px-6 py-16 text-center sm:py-20">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(420px_circle_at_50%_0%,rgba(255,255,255,0.1),transparent_72%)]" />
            <h2 className="relative text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Send proof, not a PDF.</h2>
            <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
              A profile that opens in a second, shows real work, and makes your next message worth a reply.
            </p>
            <div className="relative mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link
                href={demoEnabled ? "/api/demo-login?username=samakshg11" : "/dashboard"}
                className="btn btn-primary px-6 py-3"
              >
                Build your proof profile <ArrowRight size={15} />
              </Link>
              <Link href="/explore" className="btn btn-ghost px-6 py-3">
                Explore builders <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
