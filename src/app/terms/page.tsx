import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "Terms — ProofBoard" };

export default function Terms() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-20">
        <p className="eyebrow">ProofBoard</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Terms of use</h1>
        <div className="mt-8 space-y-5 text-[16px] leading-relaxed text-muted">
          <p>
            ProofBoard is a demonstration product. It reads public GitHub information to help developers present
            shipped work and helps visitors understand that work quickly.
          </p>
          <p>
            You are responsible for the projects, stories and links you choose to publish. Do not submit content you
            do not own or content that misrepresents someone else&apos;s work.
          </p>
          <p>
            The service is provided as-is. GitHub availability, rate limits and public profile changes can affect what
            is displayed. We may update or discontinue features as the product evolves.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
