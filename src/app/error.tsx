"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center px-6">
      <section className="w-full max-w-md border-t border-accent/60 pt-5">
        <p className="eyebrow">ProofBoard / recovery</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">That page lost the thread.</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          The data source may be busy. Try the request again, or return to the place you started.
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="btn btn-primary pressable">
            <RefreshCw size={14} /> Try again
          </button>
          <Link href="/" className="btn btn-ghost pressable">Back to ProofBoard</Link>
        </div>
      </section>
    </main>
  );
}
