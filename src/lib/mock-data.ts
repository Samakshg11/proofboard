import { HEATMAP_DAYS } from "@/lib/activity";

export type Project = {
  title: string;
  story: string;
  stack: string[];
  demoUrl?: string | null;
  repoUrl: string;
  stars: number;
  commits: number;
  accent: "lime" | "sky" | "violet" | "amber";
  icon: "chat" | "heart" | "wrench" | "code";
};

export type Profile = {
  username: string;
  name: string;
  headline: string;
  location: string;
  avatarUrl: string;
  stats: { commits: number; prs: number; liveApps: number; streak: number };
  lastSynced: string;
  projects: Project[];
  heatmap: number[];
};

export const mockProfile: Profile = {
  username: "samakshg11",
  name: "Samaksh Garg",
  headline: "Full-stack developer · React / Node · shipping real products",
  location: "Bangalore (open to relocate)",
  avatarUrl: "https://avatars.githubusercontent.com/u/153127163?v=4",
  stats: { commits: 312, prs: 1, liveApps: 4, streak: 46 },
  lastSynced: "example data",
  projects: [],
  heatmap: Array.from({ length: HEATMAP_DAYS }, () => 0),
};

export const accents: Project["accent"][] = ["lime", "sky", "amber", "violet"];
export const icons: Project["icon"][] = ["code", "chat", "wrench", "heart"];
