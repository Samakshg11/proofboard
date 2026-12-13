"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

/**
 * Public profiles are available by username. No account or GitHub login is
 * required for looking up or curating public work.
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
        <span className="label">Open a public profile</span>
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
        Enter a username to load public projects and choose up to four to publish.
      </p>
    </form>
  );
}
