"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Github, MessageSquare, HeartPulse, Share2, Wrench, Code2 } from "lucide-react";
import type { Project } from "@/lib/mock-data";
import { trackPointer } from "@/components/Spotlight";

const iconMap = {
  chat: MessageSquare,
  heart: HeartPulse,
  wrench: Wrench,
  code: Code2,
};

// Shareable page for one project, derived from its GitHub URL.
function sharePath(repoUrl: string): string | null {
  try {
    const [, owner, name] = new URL(repoUrl).pathname.split("/");
    return owner && name ? `/p/${owner}/${name}` : null;
  } catch {
    return null;
  }
}

export function ProjectCard({ project }: { project: Project }) {
  const Icon = iconMap[project.icon];
  const [copied, setCopied] = useState(false);
  const path = sharePath(project.repoUrl);

  async function shareCard() {
    if (!path) return;
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.open(path, "_blank", "noreferrer");
    }
  }

  return (
    <article
      onPointerMove={trackPointer}
      className="surface surface-hover spotlight group flex h-full flex-col overflow-hidden"
    >
      <div className="relative flex h-28 items-center justify-between px-5">
        <div className="grid-bg-mask absolute inset-0 opacity-60" />
        <div className="absolute inset-0 bg-[radial-gradient(130%_120%_at_15%_-10%,rgba(255,255,255,0.09),transparent_62%)]" />
        <span className="relative grid h-11 w-11 place-items-center rounded-[14px] border border-white/[0.15] bg-white/[0.15] text-text/80">
          <Icon size={20} strokeWidth={1.5} />
        </span>
        <span className="mono relative rounded-full border border-white/[0.15] bg-black/40 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-faint">
          {project.demoUrl ? "demo linked" : "public repo"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 border-t border-white/[0.15] p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[16px] font-semibold tracking-tight">
            {path ? (
              <Link href={path} className="pressable -my-1 py-1 transition-colors hover:text-accent-2">
                {project.title}
              </Link>
            ) : (
              project.title
            )}
          </h3>
          <span className="mono shrink-0 rounded-full border border-white/[0.15] px-2 py-0.5 text-[11px] uppercase tracking-wider text-faint">
            github
          </span>
        </div>

        <p className="text-[15px] leading-relaxed text-muted">{project.story}</p>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {project.stack.map((tag) => (
            <span key={tag} className="mono rounded-md border border-white/[0.13] bg-white/[0.07] px-2 py-1 text-[12px] text-muted">
              {tag}
            </span>
          ))}
        </div>

        <div className="mono flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.15] pt-3 text-[12px] text-faint">
          <span>{project.commits} commits / yr</span>
          <span className="text-white/20">·</span>
          <span>★ {project.stars}</span>
        </div>

        <div className="flex items-center gap-4 pt-1 text-[14px]">
          {project.demoUrl && (
            <a href={project.demoUrl} target="_blank" rel="noreferrer" className="pressable -my-2 inline-flex items-center gap-1.5 py-2 text-accent hover:opacity-80">
              Live demo <ArrowUpRight size={13} />
            </a>
          )}
          <a href={project.repoUrl} target="_blank" rel="noreferrer" className="pressable -my-2 inline-flex items-center gap-1.5 py-2 text-muted hover:text-text">
            <Github size={13} /> Source
          </a>
          {path && (
            <>
              <Link
                href={path}
                className="pressable ml-auto -my-2 inline-flex items-center gap-1.5 py-2 text-faint hover:text-text"
              >
                Project page <ArrowUpRight size={12} />
              </Link>
              <button
                onClick={shareCard}
                aria-label={`Copy share card link for ${project.title}`}
                className="pressable -my-2 inline-flex items-center gap-1.5 py-2 text-faint hover:text-text"
              >
                {copied ? <Check size={13} className="text-accent" /> : <Share2 size={13} />}
                {copied ? "Copied" : "Share card"}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
