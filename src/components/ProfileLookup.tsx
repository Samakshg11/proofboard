"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

/**
 * You do not need an account (or a GitHub login) to read a public profile.
 * This gives people a way in when they only want to look around.
 */
export function ProfileLookup({ defaultValue = "" }: { defaultValue?: string }) {
  const [username, setUsername] = useState(defaultValue);
  const router = useRouter();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const name = username.trim().replace(/^@/, "");
        if (name) router.push(`/profile/${encodeURIComponent(name)}`);
      }}
      className="mt-8 border-t border-white/[0.12] pt-6"
    >
      <label className="block">
        <span className="label">Just looking? Open a public profile</span>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="GitHub username"
            aria-label="GitHub username to preview"
            spellCheck={false}
            autoCapitalize="none"
            className="field min-w-[200px] flex-1"
          />
          <button disabled={!username.trim()} className="btn btn-ghost pressable">
            View profile <ArrowRight size={13} />
          </button>
        </div>
      </label>
      <p className="mt-2 text-[14px] text-faint">
        Reading is always public. Sign in only when you want to edit your own four projects.
      </p>
    </form>
  );
}
