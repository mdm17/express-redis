import redisClient from '../config/redis';
import { LRUCache } from 'lru-cache';

// Cache version for cache invalidation
let cacheVersion = 1;

// LRU Cache as fallback when Redis is unavailable
const lruCache = new LRUCache<string, any>({
  max: 500, // Maximum number of items
  ttl: 1000 * 60 * 60, // 1 hour TTL
  updateAgeOnGet: false,
  updateAgeOnHas: false
});

// Check if Redis is available
const isRedisAvailable = async (): Promise<boolean> => {
  try {
    const result = await redisClient.ping();
    return result === 'PONG';
  } catch (error) {
    return false;
  }
};

// Generate cache key with version
const generateCacheKey = (key: string): string => {
  return `cache:v${cacheVersion}:${key}`;
};

// Cache service interface
export class CacheService {
  /**
   * Get value from cache (Redis or LRU fallback)
   */
  static async get<T>(key: string): Promise<T | null> {
    try {
      // Try Redis first
      if (await isRedisAvailable()) {
        const versionedKey = generateCacheKey(key);
        const value = await redisClient.get(versionedKey);
        if (value) {
          return JSON.parse(value) as T;
        }
      }
    } catch (error) {
      console.error('Redis get error, falling back to LRU cache:', error);
    }

    // Fallback to LRU cache
    try {
      const value = lruCache.get(key);
      return value ? (value as T) : null;
    } catch (error) {
      console.error('LRU cache get error:', error);
      return null;
    }
  }

  /**
   * Set value in cache (Redis or LRU fallback)
   */
  static async set(key: string, value: any, ttlSeconds: number = 3600): Promise<boolean> {
    try {
      // Try Redis first
      if (await isRedisAvailable()) {
        const versionedKey = generateCacheKey(key);
        await redisClient.setex(versionedKey, ttlSeconds, JSON.stringify(value));
        return true;
      }
    } catch (error) {
      console.error('Redis set error, falling back to LRU cache:', error);
    }

    // Fallback to LRU cache
    try {
      lruCache.set(key, value, { ttl: ttlSeconds * 1000 });
      return true;
    } catch (error) {
      console.error('LRU cache set error:', error);
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  static async del(key: string): Promise<boolean> {
    try {
      // Try Redis first
      if (await isRedisAvailable()) {
        const versionedKey = generateCacheKey(key);
        await redisClient.del(versionedKey);
      }
    } catch (error) {
      console.error('Redis del error:', error);
    }

    // Also delete from LRU cache
    try {
      lruCache.delete(key);
    } catch (error) {
      console.error('LRU cache del error:', error);
    }

    return true;
  }

  /**
   * Invalidate cache by pattern (for cache versioning)
   */
  static async invalidatePattern(pattern: string): Promise<boolean> {
    try {
      // Increment cache version to invalidate all caches
      cacheVersion++;
      console.log(`Cache invalidated. New version: ${cacheVersion}`);

      // Also clear LRU cache entries matching pattern
      const keysToDelete: string[] = [];
      for (const [key] of lruCache.entries()) {
        if (key.includes(pattern)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => lruCache.delete(key));

      return true;
    } catch (error) {
      console.error('Cache invalidation error:', error);
      return false;
    }
  }

  /**
   * Invalidate all usage-related caches
   */
  static async invalidateUsageCache(): Promise<boolean> {
    return this.invalidatePattern('usage');
  }

  /**
   * Get cache version (for debugging)
   */
  static getCacheVersion(): number {
    return cacheVersion;
  }

  /**
   * Pre-warm cache for high-traffic endpoints
   */
  static async preWarmCache(key: string, fetchFn: () => Promise<any>, ttlSeconds: number = 3600): Promise<void> {
    try {
      const value = await fetchFn();
      await this.set(key, value, ttlSeconds);
      console.log(`Cache pre-warmed for key: ${key}`);
    } catch (error) {
      console.error(`Cache pre-warm failed for key ${key}:`, error);
    }
  }
}

export default CacheService;

