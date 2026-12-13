import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "pb_session";
export const STATE_COOKIE = "pb_oauth_state";

function secret() {
  return process.env.AUTH_SECRET || "dev-only-secret-change-me";
}

export function signSession(username: string) {
  const payload = Buffer.from(username).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(value?: string | null): string | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return Buffer.from(payload, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function cookieFromRequest(request: Request, name: string): string | null {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.split("; ").find((item) => item.trim().startsWith(`${name}=`));
  return match?.split("=").slice(1).join("=") ?? null;
}

export function sessionUserFromRequest(request: Request): string | null {
  return verifySession(cookieFromRequest(request, SESSION_COOKIE));
}

export async function sessionUser(): Promise<string | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export function newState() {
  return randomBytes(16).toString("hex");
}

/**
 * The origin the browser actually used for this request.
 *
 * Auth cookies and the OAuth `state` cookie only exist on the host that set
 * them. Redirecting through NEXT_PUBLIC_APP_URL breaks login whenever the app
 * is served on another host (localhost, preview deployments, a custom domain):
 * the cookie lands on one host and the next request goes to another. Deriving
 * the origin from the request keeps every hop on the same host.
 */
export function appOrigin(request: Request) {
  try {
    const origin = new URL(request.url).origin;
    if (origin && origin !== "null") return origin;
  } catch {
    // Fall through to the configured URL.
  }
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function githubAuthUrl(state: string, origin?: string) {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id) return null;
  const base = origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const params = new URLSearchParams({
    client_id: id,
    redirect_uri: `${base}/api/auth/github/callback`,
    scope: "read:user",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}
