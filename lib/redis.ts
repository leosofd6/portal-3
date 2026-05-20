import "server-only";

import { Redis } from "@upstash/redis";

let cachedClient: Redis | null = null;

function getClient(): Redis | null {
  if (cachedClient) return cachedClient;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  cachedClient = new Redis({ url, token });
  return cachedClient;
}

export function getRedis(): Redis {
  const client = getClient();
  if (!client) {
    throw new Error(
      "Upstash Redis not configured (set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN)",
    );
  }
  return client;
}

// Read-through cache. If Redis isn't configured we still serve the value
// from the loader so dev without Upstash keeps working.
export async function cache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const client = getClient();
  if (!client) return loader();

  const hit = await client.get<T>(key);
  if (hit !== null && hit !== undefined) return hit;

  const value = await loader();
  // Upstash auto-serializes JSON-compatible values.
  await client.set(key, value as unknown as string, { ex: ttlSeconds });
  return value;
}

// Invalidate a single key or every key matching a prefix (e.g. "event:").
export async function invalidate(keyOrPrefix: string): Promise<number> {
  const client = getClient();
  if (!client) return 0;

  if (!keyOrPrefix.endsWith("*") && !keyOrPrefix.endsWith(":")) {
    const removed = await client.del(keyOrPrefix);
    return removed;
  }

  const pattern = keyOrPrefix.endsWith("*") ? keyOrPrefix : `${keyOrPrefix}*`;
  let cursor: string | number = 0;
  let removed = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const result = (await client.scan(cursor, {
      match: pattern,
      count: 200,
    })) as [string | number, string[]];
    const [nextCursor, keys] = result;
    if (keys.length > 0) {
      removed += await client.del(...keys);
    }
    cursor = nextCursor;
    if (cursor === 0 || cursor === "0") break;
  }

  return removed;
}
