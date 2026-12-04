import Link from "next/link";
import { AlertCircle, ArrowRight, ArrowUpRight, Github, Link2, Activity, Share2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { Reveal } from "@/components/Reveal";
import { HEATMAP_DAYS } from "@/lib/activity";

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

      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] page-glow" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
           <span className="aurora aurora-1 left-[14%] top-[-220px] h-[520px] w-[720px] bg-[radial-gradient(circle,rgba(242,100,79,0.16),transparent_70%)]" />
          <span className="aurora aurora-2 right-[-160px] top-[40px] h-[380px] w-[420px] bg-[radial-gradient(circle,rgba(255,255,255,0.09),transparent_70%)]" />
           <span className="aurora aurora-3 left-[-180px] top-[180px] h-[360px] w-[400px] bg-[radial-gradient(circle,rgba(255,176,106,0.1),transparent_70%)]" />
        </div>
        <div className="pointer-events-none absolute inset-0 grid-bg-mask opacity-60" />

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

        <section className="relative mx-auto max-w-7xl px-6 pb-16 pt-20 text-center sm:pt-28">
           <div className="fade-up mx-auto inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/[0.07] px-3.5 py-1.5 text-[13px] text-muted">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
            Proof, not claims
          </div>

           <h1 className="fade-up stagger-1 mx-auto mt-7 max-w-5xl text-[3.4rem] leading-[0.88] sm:text-7xl lg:text-[7.5rem]">
             <span className="display block">Your résumé says you built it.</span>
             <span className="display-italic mt-3 block text-accent">
               This shows it.
            </span>
          </h1>

          <p className="fade-up stagger-2 mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted sm:text-lg">
            One link that pulls your live apps, real commits and merged PRs from GitHub — so a founder can see what you can build in ten seconds.
          </p>

          <div className="fade-up stagger-3 mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href={demoEnabled ? "/api/demo-login?username=samakshg11" : "/dashboard"}
              className="btn btn-primary px-6 py-3 text-sm"
            >
              Build your proof profile <ArrowRight size={15} />
            </Link>
            <Link href="/profile/samakshg11" className="btn btn-ghost px-6 py-3 text-sm">
              <Github size={15} /> See a live example
            </Link>
          </div>

          <p className="fade-up stagger-3 mt-4 text-[13px] text-faint">
            No signup needed — the demo opens an editor instantly.
          </p>

           <div className="fade-up stagger-4 relative mx-auto mt-16 max-w-5xl">
            <div className="pointer-events-none absolute -inset-x-8 -top-16 h-48 bg-[radial-gradient(50%_100%_at_50%_0%,rgba(255,255,255,0.09),transparent_70%)]" />
            <div className="surface relative overflow-hidden text-left">
              <div className="flex items-center gap-2 border-b border-white/[0.07] px-5 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-white/[0.14]" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/[0.15]" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/[0.07]" />
                <span className="mono mx-auto text-[12px] text-faint">proofboard.app/@you</span>
                <span className="label rounded-full border border-white/[0.15] px-2 py-0.5 text-[8px]">Live</span>
              </div>

              <div className="grid gap-8 p-6 sm:grid-cols-[1.1fr_1fr] sm:p-8">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl border border-white/[0.12] bg-gradient-to-br from-white/[0.18] to-white/[0.02] text-sm font-semibold">
                      SG
                    </div>
                    <div>
                      <div className="text-sm font-semibold">Samaksh Garg</div>
                      <div className="mono mt-0.5 text-[13px] text-accent">@samakshg11</div>
                    </div>
                    <span className="label ml-auto hidden rounded-full border border-white/[0.15] px-2 py-1 text-[8px] sm:block">
                      GitHub
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-4 gap-2">
                    {[
                      ["active days", "148"],
                      ["merged PRs", "12"],
                      ["live demos", "4"],
                      ["repos", "21"],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                        <div className="mono text-base font-semibold tabular-nums">{value}</div>
                        <div className="label mt-1 text-[8px] leading-tight">{label}</div>
                      </div>
                    ))}
                  </div>

                  <p className="mt-6 text-[14px] leading-relaxed text-muted">
                    Full-stack developer shipping real products — React, Node and everything in between.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    ["A dashboard founders actually open", "TypeScript · Next.js"],
                    ["From commits to a link you can send", "React · API"],
                    ["Real activity, not skill lists", "Node · GraphQL"],
                  ].map(([title, stack], index) => (
                    <div key={title} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="mono text-[12px] text-faint">0{index + 1}</span>
                        <span className="text-[14px] font-medium">{title}</span>
                        <span className="label ml-auto text-[8px]">{stack}</span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                        {index === 0
                          ? "Pinned, live and ready to click."
                          : index === 1
                            ? "One honest line about what shipped."
                            : "Pulled from GitHub, updated on load."}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/[0.07] px-6 py-5 sm:px-8">
                <div className="flex items-center justify-between">
                  <span className="label text-[11px]">Activity · last 12 months</span>
                  <span className="mono text-[12px] text-accent">1,284 contributions</span>
                </div>
                <div className="mt-3">
                  <ActivityHeatmap
                    days={Array.from({ length: HEATMAP_DAYS }, (_, i) => (i % 7 === 0 ? 0 : (i * 7) % 5))}
                    label="Example activity"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

         <section className="relative mx-auto max-w-7xl px-6 pb-20">
           <Reveal>
             <div className="grid gap-px overflow-hidden rounded-[14px] border border-white/[0.13] bg-white/[0.07] sm:grid-cols-3">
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

        <section className="relative mx-auto max-w-7xl px-6 pb-20">
          <div className="mx-auto max-w-2xl text-center">
             <span className="eyebrow">01 / How it works</span>
             <h2 className="display mt-3 text-4xl leading-none sm:text-6xl">Three steps. Ten seconds.</h2>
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
