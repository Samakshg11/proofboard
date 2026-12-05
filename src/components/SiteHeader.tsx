"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github } from "lucide-react";
import { cn } from "@/lib/utils";

export function SiteHeader({ username }: { username?: string }) {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      if (frame.current) return;
      frame.current = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 8);
        frame.current = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  const links = [
    { href: "/explore", label: "Explore" },
    { href: "/dashboard", label: "Editor" },
    { href: `/profile/${username ?? "samakshg11"}`, label: username ? "Profile" : "Example" },
  ];

  const isActive = (href: string) =>
    pathname === href || (href.startsWith("/profile/") && pathname.startsWith("/profile/"));

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-[color:var(--color-line)] bg-[color:var(--color-ink)]/90 transition-[background-color,border-color,box-shadow] duration-500 sm:backdrop-blur-xl",
        scrolled
          ? "border-[color:var(--color-line-2)] bg-[color:var(--color-ink)]/95 shadow-[0_24px_60px_-48px_rgba(18,62,61,0.35)]"
          : "bg-[color:var(--color-ink)]/80",
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-6">
        <Link href="/" className="pressable group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="text-[13px] text-text/90 transition-transform duration-300 group-hover:scale-110">◆</span>
          <span>ProofBoard</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[14px] transition-colors duration-200",
                index === 2 && "hidden sm:inline-flex",
                isActive(link.href)
                   ? "bg-[color:var(--color-panel-2)] text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                   : "text-muted hover:bg-[color:var(--color-panel-2)] hover:text-text",
              )}
            >
              {link.label}
            </Link>
          ))}
          <span className="mx-2 hidden h-4 w-px bg-[color:var(--color-line)] sm:block" />
          <a
            href="https://github.com/Samakshg11/proofboard"
            target="_blank"
            rel="noreferrer"
            aria-label="ProofBoard on GitHub"
            className="pressable grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-[color:var(--color-panel-2)] hover:text-text"
          >
            <Github size={15} />
          </a>
        </nav>
      </div>
    </header>
  );
}
