import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "Disclosures — ProofBoard" };

export default function Disclosures() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-20">
        <p className="eyebrow">ProofBoard</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Disclosures</h1>
        <div className="mt-8 space-y-5 text-[16px] leading-relaxed text-muted">
          <p>
            ProofBoard is a product demonstration. The default profile uses public GitHub data for
            <span className="mono text-accent"> @samakshg11 </span>
            and illustrative curated stories. It is not an employment record, reference check or guarantee of work
            quality.
          </p>
          <p>
            Activity numbers come from public GitHub data when the configured token is valid. When the GitHub API is
            unavailable, the interface clearly labels the fallback as recent public events.
          </p>
          <p>
            Project names, counts and stories shown in the landing page demo are illustrative. Connect your own
            GitHub account to see your public proof.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
