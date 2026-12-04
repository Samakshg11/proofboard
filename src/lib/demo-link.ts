// Last resort for a shipped demo: GitHub's homepage field is often left blank
// even when the README advertises a live link. Never let this break a profile —
// it only adds a link, and never replaces one the developer chose explicitly.

const CACHE_MS = 60 * 60 * 1000;
const cache = new Map<string, { url: string | null; expires: number }>();

const DEPLOY_HOST = /\.(vercel\.app|onrender\.com|render\.com|netlify\.app|herokuapp\.com|github\.io|pages\.dev|fly\.dev|railway\.app|azurewebsites\.net|workers\.dev|cloudflareworkers\.com)$/i;
const LABELED = /(live\s*demo|demo\s*:|deployed\s*(at|to)|hosted\s*(at|on)|try\s*it\s*(at|here)|live\s*(site|link))/i;
const NOT_A_DEMO = /(localhost|127\.0\.0\.1|\/api\/|\/issues?\/|\/pull\/|npmjs|vanillaframework\.io|docs?\.)/i;

function candidates(readme: string): { url: string; line: string }[] {
  const found: { url: string; line: string }[] = [];
  for (const line of readme.split("\n")) {
    for (const match of line.matchAll(/\]\((https?:\/\/[^\s)]+)\)/gi)) found.push({ url: match[1], line });
    for (const match of line.matchAll(/(?:^|[^\w/])(https?:\/\/[^\s<>"'`)\]]+)/gi)) found.push({ url: match[1], line });
  }
  return found;
}

export function findDemoLinkInReadme(readme: string): string | null {
  const found = candidates(readme).flatMap(({ url, line }) => {
    try {
      const parsed = new URL(url.replace(/[.,;]$/, ""));
      if (parsed.protocol !== "https:") return [];
      const host = parsed.hostname.toLowerCase();
      if (host === "github.com" || host.endsWith(".github.com") || host.includes("localhost")) return [];
      return [{ url: parsed.toString(), line }];
    } catch {
      return [];
    }
  });

  const labeled = found.find(({ url, line }) => LABELED.test(line) && !NOT_A_DEMO.test(url) && !NOT_A_DEMO.test(line));
  if (labeled) return labeled.url;

  const deployment = found.find(({ url }) => DEPLOY_HOST.test(new URL(url).hostname));
  return deployment?.url ?? null;
}

// Best effort: a missing or unreachable README simply means no extra link.
export async function findReadmeDemoLink(fullName: string): Promise<string | null> {
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(fullName)) return null;
  const key = fullName.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.url;

  let url: string | null = null;
  try {
    const token = process.env.GITHUB_TOKEN;
    const response = await fetch(`https://api.github.com/repos/${fullName}/readme`, {
      headers: {
        Accept: "application/vnd.github.raw+json",
        "User-Agent": "proofboard",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(1_200),
    });
    if (response.ok) url = findDemoLinkInReadme(await response.text());
  } catch {
    // Offline or rate limited — the profile still renders without it.
  }

  if (cache.size > 50) cache.clear();
  cache.set(key, { url, expires: Date.now() + CACHE_MS });
  return url;
}
