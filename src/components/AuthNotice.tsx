const MESSAGES: Record<string, string> = {
  "oauth-state": "That sign-in link expired or was opened in another tab. Start the GitHub sign-in again.",
  "oauth-failed": "GitHub did not finish the sign-in. Please try again.",
  "oauth-not-configured": "GitHub sign-in is not configured on this deployment yet.",
  "session-expired": "Your session expired. Sign in again to save your profile.",
};

/** Surfaces the `?error=` codes the auth routes redirect with. */
export function AuthNotice({ error }: { error?: string | null }) {
  if (!error) return null;
  const message = MESSAGES[error] ?? "Something went wrong during sign-in. Please try again.";

  return (
    <div
      role="alert"
      className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-[#17140d] px-4 py-3 text-[14px] text-amber-100 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]"
    >
      <span className="min-w-0 flex-1">{message}</span>
      <a href="/api/auth/github" className="btn btn-primary pressable shrink-0">
        Sign in with GitHub
      </a>
    </div>
  );
}
