import { ProfileEditor } from "@/components/ProfileEditor";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ username?: string }>;
}) {
  const { username } = await searchParams;

  return (
    <main className="relative min-h-screen">
      <div className="grid-bg absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-4xl px-6 py-12">
        <header className="mb-10">
          <div className="mono text-xs text-accent">proofboard / editor</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Build your proof profile</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            We pull your repos from GitHub. Pick up to four, write one line about what you shipped, and save. Your public link updates instantly.
          </p>
        </header>
        <ProfileEditor initialUsername={username ?? "samakshg11"} />
      </div>
    </main>
  );
}
