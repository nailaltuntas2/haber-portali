import Redis from "ioredis";

// Redis varsa onu, yoksa bellek içi sayacı kullanır (tek sunucu için yeterli).
let redis: Redis | null = null;
let redisFailed = false;
function getRedis(): Redis | null {
  if (redisFailed || !process.env.REDIS_URL) return null;
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: false, enableOfflineQueue: false });
    redis.on("error", () => {
      redisFailed = true;
      redis?.disconnect();
      redis = null;
    });
  }
  return redis;
}

const mem = new Map<string, { count: number; reset: number }>();

/** limit: pencere içindeki en fazla istek, windowSec: pencere süresi. true => izin verildi. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const r = getRedis();
  if (r && r.status === "ready") {
    try {
      const k = `rl:${key}`;
      const n = await r.incr(k);
      if (n === 1) await r.expire(k, windowSec);
      return n <= limit;
    } catch {
      /* belleğe düş */
    }
  }
  const now = Date.now();
  const e = mem.get(key);
  if (!e || e.reset < now) {
    mem.set(key, { count: 1, reset: now + windowSec * 1000 });
    if (mem.size > 50000) for (const [k, v] of mem) if (v.reset < now) mem.delete(k);
    return true;
  }
  e.count++;
  return e.count <= limit;
}
