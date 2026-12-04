import Link from "next/link";
import { Github } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="editorial-rule mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-9 sm:flex-row sm:justify-between">
          <p className="mono text-[12px] uppercase tracking-[0.16em] text-faint">
          <span className="text-accent">◆</span> ProofBoard — proof, not claims.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[14px] text-muted">
          <Link href="/explore" className="transition-colors hover:text-text">Explore</Link>
          <Link href="/dashboard" className="transition-colors hover:text-text">Editor</Link>
          <Link href="/profile/samakshg11" className="transition-colors hover:text-text">Example</Link>
          <a
            href="https://github.com/Samakshg11/proofboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-text"
          >
            <Github size={13} /> Source
          </a>
        </nav>
      </div>
    </footer>
  );
}
