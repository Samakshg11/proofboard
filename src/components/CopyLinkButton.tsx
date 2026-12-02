"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

export function CopyLinkButton({ path }: { path: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const [url, setUrl] = useState("");

  function fullUrl() {
    return `${window.location.origin}${path}`;
  }

  async function copy() {
    const value = fullUrl();
    setUrl(value);

    // Modern clipboard API needs a secure context; fall back for plain HTTP/LAN demos.
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setState("copied");
      } else {
        const input = document.createElement("textarea");
        input.value = value;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(input);
        setState(ok ? "copied" : "failed");
      }
    } catch {
      setState("failed");
    }

    window.setTimeout(() => setState("idle"), 4000);
  }

  async function share() {
    const value = fullUrl();
    setUrl(value);
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: "ProofBoard", text: "See what I shipped — proof, not claims.", url: value });
    } catch {
      // User dismissed the share sheet; leave the URL visible so they can copy it.
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel-2 px-4 py-2 text-sm font-medium hover:border-accent hover:text-accent"
        >
          {state === "copied" ? <Check size={16} /> : <Link2 size={16} />}
          {state === "copied" ? "Link copied" : state === "failed" ? "Select the link below" : "Copy profile link"}
        </button>
        <button
          onClick={share}
          aria-label="Share profile link"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm text-muted hover:border-accent hover:text-accent"
        >
          <Share2 size={16} /> <span className="hidden sm:inline">Share</span>
        </button>
      </div>
      {state === "failed" && url && (
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Profile link"
          className="mono w-full max-w-[280px] rounded-md border border-accent/40 bg-ink px-2 py-1 text-[11px] text-accent outline-none"
        />
      )}
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "Profile link copied to clipboard" : state === "failed" ? "Copy failed. The link is shown below for manual copying." : ""}
      </span>
    </div>
  );
}
