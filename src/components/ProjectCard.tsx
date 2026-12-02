import { ArrowUpRight, Github, MessageSquare, HeartPulse, Wrench, Code2 } from "lucide-react";
import type { Project } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const iconMap = {
  chat: MessageSquare,
  heart: HeartPulse,
  wrench: Wrench,
  code: Code2,
};

const accentMap = {
  lime: "from-lime-400/20 to-transparent text-accent",
  sky: "from-sky-400/20 to-transparent text-accent-2",
  violet: "from-violet-400/20 to-transparent text-violet-300",
  amber: "from-amber-400/20 to-transparent text-amber-300",
};

export function ProjectCard({ project }: { project: Project }) {
  const Icon = iconMap[project.icon];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-all duration-300 hover:-translate-y-1 hover:border-accent/60">
      <div className={cn("relative flex h-32 items-center justify-center bg-gradient-to-br", accentMap[project.accent])}>
        <div className="grid-bg absolute inset-0 opacity-60" />
        <Icon size={40} strokeWidth={1.4} className="relative opacity-80" />
        <span className="mono absolute bottom-3 left-4 text-[10px] uppercase tracking-[0.2em] text-muted">
          {project.demoUrl ? "demo linked" : "public repo"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold tracking-tight">{project.title}</h3>
          <span className="mono rounded-full border border-line px-2 py-0.5 text-[10px] text-muted">github</span>
        </div>

        <p className="text-sm leading-relaxed text-muted">{project.story}</p>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {project.stack.map((tag) => (
            <span key={tag} className="mono rounded-md bg-panel-2 px-2 py-1 text-[10px] text-muted">{tag}</span>
          ))}
        </div>

        <div className="mono flex flex-wrap items-center gap-3 border-t border-line pt-3 text-[10px] text-muted">
          <span>{project.commits} commits in the last year</span>
          <span>★ {project.stars}</span>
          <span className="text-accent">GitHub-sourced</span>
        </div>

        <div className="flex items-center gap-4 border-t border-line pt-4 text-xs">
          {project.demoUrl && (
            <a href={project.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-accent hover:underline">
              Live demo <ArrowUpRight size={13} />
            </a>
          )}
          <a href={project.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-muted hover:text-text">
            <Github size={13} /> Source
          </a>
        </div>
      </div>
    </article>
  );
}
