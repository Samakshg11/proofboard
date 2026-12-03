"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github } from "lucide-react";
import { cn } from "@/lib/utils";

export function SiteHeader({ username }: { username?: string }) {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
        "sticky top-0 z-50 border-b backdrop-blur-2xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-500",
        scrolled
          ? "border-white/[0.16] bg-black/75 shadow-[0_24px_60px_-48px_rgba(0,0,0,1)]"
          : "border-white/[0.09] bg-black/40",
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-6">
        <Link href="/" className="group flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="text-[13px] text-text/90 transition-transform duration-300 group-hover:scale-110">◆</span>
          <span>ProofBoard</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-[14px] transition-all duration-300",
                index === 2 && "hidden sm:inline-block",
                isActive(link.href)
                  ? "bg-white/[0.1] text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  : "text-muted hover:bg-white/[0.07] hover:text-text",
              )}
            >
              {link.label}
            </Link>
          ))}
          <span className="mx-2 hidden h-4 w-px bg-white/10 sm:block" />
          <a
            href="https://github.com/Samakshg11/proofboard"
            target="_blank"
            rel="noreferrer"
            aria-label="ProofBoard on GitHub"
            className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.15] hover:text-text"
          >
            <Github size={15} />
          </a>
        </nav>
      </div>
    </header>
  );
}
