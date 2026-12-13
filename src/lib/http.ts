import { createHash } from "node:crypto";
import { redisRateLimit } from "@/lib/redis";

const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit = 60, windowMs = 60_000) {
  const now = Date.now();
  if (buckets.size > 5_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.reset <= now) buckets.delete(bucketKey);
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export async function distributedRateLimit(key: string, limit = 60, windowMs = 60_000) {
  const remote = await redisRateLimit(key, limit, windowMs);
  return remote ?? rateLimit(key, limit, windowMs);
}

export function etag(value: string) {
  return `"${createHash("sha256").update(value).digest("base64url")}"`;
}

export function cachedJson(request: Request, body: unknown, _maxAge = 60) {
  const serialized = JSON.stringify(body);
  const tag = etag(serialized);
  // The profile body carries the user's current pins. Letting the browser keep
  // it for a minute meant a save followed by a reload showed the old selection.
  // Revalidate every time; the ETag still makes unchanged responses cheap.
  const headers = { ETag: tag, "Cache-Control": "private, no-cache, must-revalidate" };
  if (request.headers.get("if-none-match") === tag) {
    return new Response(null, { status: 304, headers });
  }
  return Response.json(body, { headers });
}
