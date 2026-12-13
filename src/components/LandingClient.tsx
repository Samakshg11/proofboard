"use client";

import dynamic from "next/dynamic";
import { AuthNotice } from "@/components/AuthNotice";

const TealProofBoardLanding = dynamic(
  () => import("@/components/ui/teal-treasury-landing"),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-[#f5f4ee]" />,
  },
);

export default function LandingClient({ authError }: { authError?: string | null }) {
  return (
    <>
      <AuthNotice error={authError} />
      <TealProofBoardLanding
      brand="ProofBoard"
      palette="teal"
      hero={{
        title: "Your *résumé* says you built it.\nThis *shows* it.",
        text: "Connect GitHub, curate four projects and share one link that shows your live work, real commits and merged pull requests.",
        primary: { label: "Build your profile", href: "/api/auth/github" },
        secondary: { label: "See a live example", href: "/profile/samakshg11" },
      }}
      benefits={{
        label: "Why proof wins",
        text: "Hiring is noisy, but proof doesn't have to be. With *ProofBoard,* connect your work, choose what matters and give founders one clear place to look.",
        stats: [
          { value: 4, label: "Projects per profile" },
          { value: 100, suffix: "%", label: "Activity from GitHub" },
          { value: 10, suffix: "s", label: "To understand the work" },
        ],
      }}
      features={{
        label: "How it works",
        items: [
          {
            title: "Connect your work",
            text: "Connect GitHub, choose four strong projects and add one honest line to each. Live demo links are detected automatically and source is always one click away.",
          },
          {
            title: "Curate with intent",
            text: "Move from raw repositories to a clear story. Pick what matters, write the context and publish a profile founders can actually read.",
          },
          {
            title: "One clear link",
            text: "One link with your projects, activity and proof signals — always current because it comes from GitHub.",
          },
        ],
      }}
      evidence={{
        title: "Signals behind the work: *four* curated projects, all linked to source",
        limit: 4,
        perBank: 1,
        items: [
          { title: "Evidence network", text: "Projects, demos and activity" },
          { title: "Project pages", text: "Always linked to source" },
          { title: "Merged PRs", text: "Straight from GitHub" },
          { title: "Activity heatmap", text: "A consistent shipping record" },
        ],
      }}
      pricing={{
        label: "Access",
        price: "Free",
        unit: "for builders",
        intro: "Everything you need to present real work:",
        items: [
          "Four curated projects with live demos and source",
          "Live demos, source links and project pages",
          "GitHub activity and profile analytics in one place",
        ],
        note: "Free for builders. Team analytics are optional and clearly explained before you enable them.",
        team: null,
      }}
      cta={{
        title: "Ready to show\nproof, not claims?",
        text: "Build a profile from the work you already shipped. No portfolio rewrite, no self-reported skill list, no PDF.",
        button: "Build your profile",
        secondary: { label: "Explore builders", href: "/explore" },
      }}
      onGetStarted={() => {
        if (typeof window !== "undefined") {
          window.location.assign("/api/auth/github");
        }
        return true;
      }}
      operating={{
        title: "Looking for a hiring signal you can trust?",
        text: "ProofBoard gives founders a short, credible path from a profile to the work: live demos, source, activity and the story behind each project.",
        link: { label: "Explore builder profiles", href: "/explore" },
      }}
      resources={{
        title: "*Helpful resources* for showing the work\nthat actually got shipped",
        items: [
          { title: "Introducing ProofBoard: proof, not claims", tag: "Product demo", art: "dashboard", href: "/profile/samakshg11" },
          { title: "Why proof beats a résumé", tag: "Guide", art: "report", href: "/explore" },
          { title: "How founders read a profile", tag: "Guide", art: "line", href: "/dashboard" },
          { title: "Curating four projects that matter", tag: "Guide", art: "multi", href: "/dashboard" },
        ],
      }}
      footer={{
        columns: [
          { title: "Product", links: [{ label: "Proof profiles", href: "#features" }, { label: "Explore builders", href: "/explore" }, { label: "Example profile", href: "/profile/samakshg11" }, { label: "FAQ", href: "#faq" }] },
          { title: "Builders", links: [{ label: "Build your profile", href: "/dashboard" }, { label: "Sign in with GitHub", href: "/api/auth/github" }, { label: "Saved projects", href: "/dashboard" }] },
          { title: "Why proof", links: [{ label: "How it works", href: "#features" }, { label: "Signals behind work", href: "#evidence" }, { label: "Access", href: "#pricing" }] },
          { title: "Company", links: [{ label: "Terms", href: "/terms" }, { label: "Privacy", href: "/privacy" }, { label: "Disclosures", href: "/disclosures" }] },
          { title: "Resources", links: [{ label: "Help center", href: "#faq" }, { label: "Source", href: "https://github.com/Samakshg11/proofboard" }] },
        ],
        legal: "ProofBoard is a product demo and this page is a template. Nothing here is an offer, endorsement or guarantee of work. Project names, counts and stories are illustrative; connect GitHub to see your own public proof.",
      }}
      />
    </>
  );
}
