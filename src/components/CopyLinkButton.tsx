"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

export function CopyLinkButton({ path, label = "Copy profile link" }: { path: string; label?: string }) {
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
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button onClick={copy} className="btn btn-primary pressable">
          {state === "copied" ? <Check size={15} /> : <Link2 size={15} />}
          {state === "copied" ? "Link copied" : state === "failed" ? "Select the link below" : label}
        </button>
        <button
          onClick={share}
          aria-label="Share profile link"
          className="pressable grid h-11 w-11 place-items-center rounded-full border border-white/[0.14] bg-white/[0.13] text-muted hover:border-white/25 hover:text-text"
        >
          <Share2 size={15} />
        </button>
      </div>
      {state === "failed" && url && (
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Profile link"
          className="field mono w-full max-w-[280px] text-[13px]"
        />
      )}
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "Link copied to clipboard" : state === "failed" ? "Copy failed. The link is shown below for manual copying." : ""}
      </span>
    </div>
  );
}
