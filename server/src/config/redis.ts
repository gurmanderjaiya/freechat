// In-memory fallback when Redis is not available
const memoryStore = new Map<string, string | Set<string>>();

export async function getRedisClient() {
  // Return a simple in-memory client interface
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
