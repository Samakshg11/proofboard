import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

// Redis is optional so local development and self-hosted installs keep working.
const client = url && token ? new Redis({ url, token }) : null;

export function redisEnabled() {
  return Boolean(client);
}

export async function redisGet<T>(key: string): Promise<T | null> {
  if (!client) return null;
  try {
    return await client.get<T>(key);
  } catch {
    return null;
  }
}

export async function redisSet(key: string, value: unknown, seconds: number) {
  if (!client) return;
  try {
    await client.set(key, value, { ex: seconds });
  } catch {
    // Redis must never take the application down.
  }
}

export async function redisDelete(key: string) {
  if (!client) return;
  try {
    await client.del(key);
  } catch {
    // Best effort invalidation; the short TTL remains the safety net.
  }
}

export async function redisRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean | null> {
  if (!client) return null;
  const bucket = `proofboard:rl:${key}:${Math.floor(Date.now() / windowMs)}`;
  try {
    const count = await client.incr(bucket);
    if (count === 1) await client.expire(bucket, Math.ceil(windowMs / 1000));
    return count <= limit;
  } catch {
    return null;
  }
}
