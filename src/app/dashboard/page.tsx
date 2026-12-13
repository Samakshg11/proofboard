import Link from "next/link";
import { ArrowUpRight, LogOut } from "lucide-react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ApplicationsBoard } from "@/components/ApplicationsBoard";
import { Analytics } from "@/components/Analytics";
import { AuthNotice } from "@/components/AuthNotice";
import { ProfileLookup } from "@/components/ProfileLookup";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { sessionUser } from "@/lib/session";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; username?: string }>;
}) {
  const params = await searchParams;
  const user = await sessionUser();
  if (!user) {
    return (
      <>
        <AuthNotice error={params.error} />
        <SiteHeader />
        <main className="relative flex flex-1 items-center justify-center px-6 py-24">
          <div className="w-full max-w-lg border-t border-white/[0.14] pt-6">
            <p className="eyebrow">Your profile</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Sign in to build your profile</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              ProofBoard reads your public GitHub work. Sign in once and we already know which account to edit — you never have to type your username again.
            </p>
            <a href="/api/auth/github" className="btn btn-primary mt-7">
              Continue with GitHub <ArrowUpRight size={14} />
            </a>
            <ProfileLookup defaultValue={params.username ?? ""} />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const username = user;

  return (
    <>
      <AuthNotice error={params.error} />
      <SiteHeader username={user ?? undefined} />
      <main className="relative flex-1">
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />

        <div className="relative mx-auto max-w-7xl px-6 pb-24 pt-14">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Your profile</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Build your profile</h1>
              <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">
                Choose up to four projects, write one honest line for each, and save. We’ll show you the strongest ones first — you decide what founders see.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/profile/${username}`} className="btn btn-ghost">
                Public page <ArrowUpRight size={13} />
              </Link>
              {user && (
                <Link href="/api/logout" className="btn btn-ghost">
                  <LogOut size={13} /> Sign out
                </Link>
              )}
            </div>
          </div>

          <div className="mt-14 grid gap-14 border-t border-white/[0.13] pt-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12 xl:gap-16">
            <Reveal className="min-w-0">
              <ProfileEditor initialUsername={username} canEdit={Boolean(user)} />
            </Reveal>

            <aside className="min-w-0 space-y-14 lg:border-l lg:border-white/[0.1] lg:pl-10 xl:pl-12">
              <Reveal delay={120}>
                <Analytics username={username} />
              </Reveal>
              <Reveal delay={200} className="border-t border-white/[0.13] pt-12">
                <ApplicationsBoard canEdit={Boolean(user)} />
              </Reveal>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
