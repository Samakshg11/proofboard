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
      className="surface surface-hover spotlight group flex h-full flex-col p-5"
    >
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.14] bg-white/[0.06] text-text/80">
              <Icon size={15} strokeWidth={1.7} />
            </span>
            <h3 className="min-w-0 truncate text-[16px] font-semibold tracking-tight">
            {path ? (
              <Link href={path} className="pressable -my-1 py-1 transition-colors hover:text-accent-2">
                {project.title}
              </Link>
            ) : (
              project.title
            )}
            </h3>
          </div>
          <span className="mono shrink-0 text-[10px] uppercase tracking-[0.16em] text-faint">
            {project.demoUrl ? "live" : "source"}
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
