import { Redis } from "@upstash/redis";
import { createClient } from "redis";

/**
 * Key-value store for jobs, caches and generated guides, in this order:
 * Upstash Redis over REST (UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN),
 * any standard Redis server (REDIS_URL, e.g. Redis Cloud or Vercel's Redis integration),
 * otherwise an in-memory map that only works while one dev server process is running.
 */
export interface Store {
  readonly kind: "redis" | "memory";
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  /** Set only if absent. Returns true when this call took the key (a lock). */
  setNx(key: string, value: unknown, ttlSeconds: number): Promise<boolean>;
  del(key: string): Promise<void>;
  incr(key: string, ttlSeconds: number): Promise<number>;
}

function redisStore(url: string, token: string): Store {
  const r = new Redis({ url, token });
  return {
    kind: "redis",
    async get<T>(key: string) {
      return (await r.get<T>(key)) ?? null;
    },
    async set(key, value, ttl) {
      if (ttl) await r.set(key, value, { ex: ttl });
      else await r.set(key, value);
    },
    async setNx(key, value, ttl) {
      return (await r.set(key, value, { nx: true, ex: ttl })) === "OK";
    },
    async del(key) {
      await r.del(key);
    },
    async incr(key, ttl) {
      const n = await r.incr(key);
      if (n === 1) await r.expire(key, ttl);
      return n;
    },
  };
}

/** A standard Redis server over TCP (redis:// or rediss://). Values are stored as JSON. */
function tcpRedisStore(url: string): Store {
  const client = createClient({ url, socket: { connectTimeout: 5000 } });
  client.on("error", (e) => console.error("[redis]", e.message));
  let ready: Promise<unknown> | null = null;
  const c = async () => {
    ready ??= client.connect().catch((e) => {
      ready = null;
      throw e;
    });
    await ready;
    return client;
  };
  return {
    kind: "redis",
    async get<T>(key: string) {
      const raw = await (await c()).get(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    },
    async set(key, value, ttl) {
      await (await c()).set(key, JSON.stringify(value), ttl ? { EX: ttl } : undefined);
    },
    async setNx(key, value, ttl) {
      return (await (await c()).set(key, JSON.stringify(value), { NX: true, EX: ttl })) === "OK";
    },
    async del(key) {
      await (await c()).del(key);
    },
    async incr(key, ttl) {
      const r = await c();
      const n = await r.incr(key);
      if (n === 1) await r.expire(key, ttl);
      return n;
    },
  };
}

type Entry = { v: unknown; exp: number | null };
const g = globalThis as unknown as { __memStore?: Map<string, Entry> };

function memoryStore(): Store {
  const m = (g.__memStore ??= new Map());
  const live = (key: string) => {
    const e = m.get(key);
    if (!e) return null;
    if (e.exp && e.exp < Date.now()) {
      m.delete(key);
      return null;
    }
    return e;
  };
  return {
    kind: "memory",
    async get<T>(key: string) {
      const e = live(key);
      return e ? (structuredClone(e.v) as T) : null;
    },
    async set(key, value, ttl) {
      m.set(key, { v: structuredClone(value), exp: ttl ? Date.now() + ttl * 1000 : null });
    },
    async setNx(key, value, ttl) {
      if (live(key)) return false;
      m.set(key, { v: value, exp: Date.now() + ttl * 1000 });
      return true;
    },
    async del(key) {
      m.delete(key);
    },
    async incr(key, ttl) {
      const e = live(key);
      const n = (typeof e?.v === "number" ? e.v : 0) + 1;
      m.set(key, { v: n, exp: e?.exp ?? Date.now() + ttl * 1000 });
      return n;
    },
  };
}

/**
 * First non-empty env value whose name is one of `names`, or ends with one of `suffixes`.
 * Vercel's storage integrations can add a custom prefix (e.g. UPSTASH_REDIS_REST_KV_REST_API_URL).
 */
export function envLookup(env: Record<string, string | undefined>, names: string[], suffixes: string[] = []): string | undefined {
  for (const n of names) if (env[n]?.trim()) return env[n]!.trim();
  for (const [k, v] of Object.entries(env)) {
    if (!v?.trim() || /READ_ONLY/.test(k)) continue;
    if (suffixes.some((s) => k.endsWith(`_${s}`))) return v.trim();
  }
  return undefined;
}

let cached: Store | null = null;
export function getStore(): Store {
  if (cached) return cached;
  const env = process.env;
  const url = envLookup(env, ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"], ["KV_REST_API_URL"]);
  const token = envLookup(env, ["UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_TOKEN"], ["KV_REST_API_TOKEN"]);
  const tcp = envLookup(env, ["REDIS_URL", "KV_URL"], ["REDIS_URL", "KV_URL"]);
  cached = url && token ? redisStore(url, token) : tcp ? tcpRedisStore(tcp) : memoryStore();
  return cached;
}

export const DAY = 24 * 3600;
