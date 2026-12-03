interface CacheEntry {
  value: unknown;
  expiry: number;
}

/**
 * Small in-process cache. Free-tier deployments run a single instance, so this
 * removes the repeat database round-trips without an external service.
 */
class CacheService {
  private memoryCache = new Map<string, CacheEntry>();

  async get<T>(key: string): Promise<T | null> {
    const cached = this.memoryCache.get(key);
    if (!cached) return null;
    if (Date.now() > cached.expiry) {
      this.memoryCache.delete(key);
      return null;
    }
    return cached.value as T;
  }

  async set(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    this.memoryCache.set(key, {
      value,
      expiry: Date.now() + ttlSeconds * 1000,
    });
  }

  async delPattern(patternPrefix: string): Promise<void> {
    for (const key of this.memoryCache.keys()) {
      if (key.startsWith(patternPrefix)) {
        this.memoryCache.delete(key);
      }
    }
  }

  clear(): void {
    this.memoryCache.clear();
  }
}

export const cache = new CacheService();
