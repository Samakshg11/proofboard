import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

// Redis is optional. A bad URL or token must never take the application down:
// we disable Redis and keep using the local hot cache instead.
let client: Redis | null = null;
let status: "disabled" | "configured" | "invalid" = "disabled";

if (url && token) {
  if (!/^https:\/\//i.test(url)) {
    status = "invalid";
    if (process.env.NODE_ENV !== "production") {
      console.warn("[redis] Ignoring UPSTASH_REDIS_REST_URL: expected an https:// REST URL.");
    }
  } else {
    try {
      client = new Redis({ url, token });
      status = "configured";
    } catch {
      status = "invalid";
      if (process.env.NODE_ENV !== "production") {
        console.warn("[redis] Could not initialise Upstash client; using local cache.");
      }
    }
  }
}

export function redisEnabled() {
  return Boolean(client);
}

export function redisStatus() {
  return status;
}

export async function redisPing(): Promise<boolean> {
  if (!client) return false;
  try {
    const result = await client.ping();
    return String(result).toUpperCase() === "PONG";
  } catch {
    return false;
  }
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
