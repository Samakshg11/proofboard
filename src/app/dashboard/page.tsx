import Link from "next/link";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ApplicationsBoard } from "@/components/ApplicationsBoard";
import { Analytics } from "@/components/Analytics";
import { sessionUser } from "@/lib/session";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ username?: string }>;
}) {
  const user = await sessionUser();
  const params = await searchParams;
  const username = user ?? params.username ?? "samakshg11";

  return (
    <main className="relative min-h-screen">
      <div className="grid-bg absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-4xl px-6 py-12">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mono text-xs text-accent">proofboard / editor</div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Build your proof profile</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Pick your best repos, add one line about what you shipped, and track the founders you reach.
            </p>
          </div>
          <div className="flex gap-4 text-xs">
            <Link href="/explore" className="text-muted hover:text-accent">Explore</Link>
            <Link href={`/profile/${username}`} className="text-muted hover:text-accent">Public page</Link>
            {user && <Link href="/api/logout" className="text-muted hover:text-accent">Sign out</Link>}
          </div>
        </header>

        <div className="space-y-14">
          <ProfileEditor initialUsername={username} canEdit={Boolean(user)} />
          <Analytics username={username} />
          <ApplicationsBoard canEdit={Boolean(user)} />
        </div>
      </div>
    </main>
  );
}
