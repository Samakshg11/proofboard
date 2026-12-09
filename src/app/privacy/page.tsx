import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "Privacy — ProofBoard" };

export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-20">
        <p className="eyebrow">ProofBoard</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Privacy</h1>
        <div className="mt-8 space-y-5 text-[16px] leading-relaxed text-muted">
          <p>
            ProofBoard reads public GitHub data for the username you choose. We store only the profile details,
            selected projects, one-line stories and demo links needed to render your public proof profile.
          </p>
          <p>
            Sign-in uses a signed, HTTP-only session cookie. Saved profile changes are scoped to the signed-in
            GitHub account and cannot be edited by another user.
          </p>
          <p>
            Profile view counts are used as aggregate analytics. Contact the project owner if you want data removed
            from this demonstration deployment.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
