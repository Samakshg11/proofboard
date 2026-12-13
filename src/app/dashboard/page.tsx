import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; username?: string }>;
}) {
  const params = await searchParams;
  const username = params.username?.trim() ?? "";

  return (
    <>
      <SiteHeader />
      <main className="relative flex-1">
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />

        <div className="relative mx-auto max-w-7xl px-6 pb-24 pt-14">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">ProofBoard editor</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Turn GitHub work into proof</h1>
              <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">
                Enter any GitHub username. We’ll load the public repositories, recommend the strongest four, and let you choose what to publish.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {username && <Link href={`/profile/${username}`} className="btn btn-ghost">Public page <ArrowUpRight size={13} /></Link>}
            </div>
          </div>

          <div className="mt-14 border-t border-white/[0.13] pt-10">
            <Reveal className="min-w-0">
              <ProfileEditor initialUsername={username} />
            </Reveal>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
