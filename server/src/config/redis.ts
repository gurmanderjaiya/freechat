import { createClient, type RedisClientType } from "redis";

let redisClient: RedisClientType | null = null;
let useRedis = true;

// In-memory fallback
const memoryStore = new Map<string, string | Set<string>>();

function createMemoryClient() {
  return {
    async get(key: string): Promise<string | null> {
      const val = memoryStore.get(key);
      if (typeof val === "string") return val;
      return null;
    },
    async set(key: string, value: string): Promise<void> {
      memoryStore.set(key, value);
    },
    async del(key: string): Promise<void> {
      memoryStore.delete(key);
    },
    async sAdd(key: string, ...values: string[]): Promise<number> {
      let set = memoryStore.get(key);
      if (!(set instanceof Set)) {
        set = new Set();
        memoryStore.set(key, set);
      }
      let added = 0;
      for (const v of values) {
        if (!set.has(v)) {
          set.add(v);
          added++;
        }
      }
      return added;
    },
    async sRem(key: string, ...values: string[]): Promise<number> {
      const set = memoryStore.get(key);
      if (!(set instanceof Set)) return 0;
      let removed = 0;
      for (const v of values) {
        if (set.has(v)) {
          set.delete(v);
          removed++;
        }
      }
      return removed;
    },
    async sMembers(key: string): Promise<string[]> {
      const set = memoryStore.get(key);
      if (set instanceof Set) return Array.from(set);
      return [];
    },
  };
}

export async function getRedisClient() {
  const redisUrl = process.env.REDIS_URL;

  // If no Redis URL configured, use in-memory
  if (!redisUrl || !useRedis) {
    return createMemoryClient();
  }

  if (!redisClient) {
    try {
      redisClient = createClient({ url: redisUrl });
      redisClient.on("error", (err) => {
        console.error("Redis Client Error:", err);
        useRedis = false;
        redisClient = null;
      });
      redisClient.on("connect", () => {
        console.log("Redis connected");
      });
      await redisClient.connect();
    } catch (error) {
      console.error("Failed to connect to Redis, using in-memory fallback");
      useRedis = false;
      return createMemoryClient();
    }
  }

  return redisClient;
}
