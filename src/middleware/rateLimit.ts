import { Request, Response, NextFunction } from 'express';
import redisClient from '../config/redis';
import { AuthRequest } from './auth';

/**
 * Rate limiting middleware
 * Limits each user to 5 requests per minute per endpoint
 * Uses Redis to track request counts
 */
export const rateLimit = async (
  req: Request | AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get user identifier (user ID if authenticated, otherwise IP address)
    const userId = (req as AuthRequest).user?.id 
      ? `user:${(req as AuthRequest).user!.id}` 
      : `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    
    // Get endpoint identifier (method + path)
    const endpoint = `${req.method}:${req.path}`;
    
    // Create Redis key: ratelimit:userId:endpoint
    const key = `ratelimit:${userId}:${endpoint}`;
    
    // Rate limit configuration
    const maxRequests = 5;
    const windowSeconds = 60; // 1 minute
    
    // Check if Redis is available
    if (redisClient.status !== 'ready') {
      // If Redis is not available, allow the request (fail open)
      console.warn('Redis not available, skipping rate limit check');
      next();
      return;
    }
    
    // Increment counter atomically
    const count = await redisClient.incr(key);
    
    // If this is the first request in the window, set expiration
    if (count === 1) {
      await redisClient.expire(key, windowSeconds);
    }
    
    // Check if rate limit exceeded
    if (count > maxRequests) {
      // Rate limit exceeded
      const ttl = await redisClient.ttl(key);
      res.status(429).json({
        status: 'error',
        message: 'Too many requests. Maximum 5 requests per minute per endpoint.',
        retryAfter: ttl > 0 ? ttl : windowSeconds
      });
      return;
    }
    
    // Set response headers
    const remaining = Math.max(0, maxRequests - count);
    const ttl = await redisClient.ttl(key);
    const resetTime = ttl > 0 ? Date.now() + (ttl * 1000) : Date.now() + (windowSeconds * 1000);
    
    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', resetTime.toString());
    
    next();
  } catch (error) {
    // On error, allow the request (fail open)
    console.error('Rate limit error:', error);
    next();
  }
};

