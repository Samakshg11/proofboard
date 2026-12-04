import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

/** Immediate feedback while the profile's GitHub data is fetched on the server. */
export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main className="relative flex-1" role="status" aria-label="Loading profile">
        <span className="sr-only">Loading profile</span>
        <div className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]" />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-14">
          <div className="flex items-center gap-5">
            <div className="skeleton h-[84px] w-[84px] rounded-[22px]" />
            <div className="w-full max-w-sm space-y-2.5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-9 w-56" />
              <div className="skeleton h-3 w-32" />
            </div>
          </div>
          <div className="skeleton mt-6 h-4 w-2/3 max-w-xl" />

          <div className="surface mt-9 grid grid-cols-2 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="px-5 py-4">
                <div className="skeleton h-7 w-14" />
                <div className="skeleton mt-2 h-3 w-20" />
              </div>
            ))}
          </div>

          <div className="mt-16 border-b border-white/[0.13] pb-4">
            <div className="space-y-2">
              <div className="skeleton h-5 w-32" />
              <div className="skeleton h-4 w-64" />
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="surface flex h-[370px] flex-col p-5">
                <div className="skeleton h-11 w-11 rounded-[14px]" />
                <div className="skeleton mt-8 h-5 w-2/3" />
                <div className="skeleton mt-3 h-3 w-full" />
                <div className="skeleton mt-2 h-3 w-4/5" />
                <div className="mt-auto border-t border-white/[0.1] pt-3">
                  <div className="skeleton h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
