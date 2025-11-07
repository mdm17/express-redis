import { Request, Response, NextFunction } from 'express';
import CacheService from '../services/cache.service';

// Cache TTL: 1 hour (3600 seconds)
const CACHE_TTL = 3600;

/**
 * Cache middleware for /api/usage/* endpoints
 * Caches responses for 1 hour
 */
export const cacheMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Only cache GET requests
  if (req.method !== 'GET') {
    next();
    return;
  }

  // Generate cache key from request path and query
  const cacheKey = `usage:${req.path}:${JSON.stringify(req.query)}`;

  try {
    // Try to get from cache
    const cachedData = await CacheService.get(cacheKey);

    if (cachedData) {
      // Set cache hit header
      res.set('X-Cache', 'HIT');
      res.status(200).json(cachedData);
      return;
    }

    // Cache miss - continue to handler
    // Store original json method
    const originalJson = res.json.bind(res);

    // Override json method to cache response
    res.json = function (body: any) {
      // Cache the response (async, don't wait)
      CacheService.set(cacheKey, body, CACHE_TTL).catch((error) => {
        console.error('Failed to cache response:', error);
      });

      // Set cache miss header
      res.set('X-Cache', 'MISS');
      return originalJson(body);
    };

    next();
  } catch (error) {
    console.error('Cache middleware error:', error);
    // On error, continue without caching
    next();
  }
};

export default cacheMiddleware;

