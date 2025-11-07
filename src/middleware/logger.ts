import { Request, Response, NextFunction } from 'express';
import Log from '../models/Log';
import CacheService from '../services/cache.service';
import PubSubService from '../services/pubsub.service';
import { verifyToken, extractToken } from '../utils/jwt';
import User from '../models/User';
import { AuthRequest } from './auth';

const requestLogger = async (req: Request | AuthRequest, res: Response, next: NextFunction) => {
  try {
    // Get client IP address
    const ip = req.ip || 
               req.socket.remoteAddress || 
               (req.headers['x-forwarded-for'] as string)?.split(',')[0] || 
               'unknown';

    // Try to get API key from multiple sources
    let api_key = 'guest';

    // 1. Check if user is already attached by auth middleware
    if ((req as AuthRequest).user) {
      api_key = (req as AuthRequest).user!.api_key;
    } 
    // 2. Try to get from JWT token if not already authenticated
    else {
      // Get token from Authorization header or query params
      const authHeaderValue = 
        req.headers.authorization || 
        req.headers.Authorization || 
        req.headers['authorization'] ||
        req.headers['Authorization'];
      
      const authHeader = Array.isArray(authHeaderValue) 
        ? authHeaderValue[0] 
        : authHeaderValue;
      
      const tokenFromHeader = extractToken(authHeader);
      const tokenFromQuery = typeof req.query.token === 'string' ? req.query.token.trim() : undefined;
      const token = tokenFromHeader || tokenFromQuery;

      // Try to decode JWT token and get user
      if (token) {
        try {
          const decoded = verifyToken(token);
          if (decoded) {
            const user = await User.findByPk(decoded.id);
            if (user) {
              api_key = user.api_key;
            }
          }
        } catch (error) {
          // Token invalid or expired, continue to fallback
        }
      }
    }

    // 3. Fallback to API key from headers or query params
    if (api_key === 'guest') {
      api_key = (req.headers['x-api-key'] as string) || 
                (req.headers['api-key'] as string) || 
                (req.query.api_key as string) || 
                'guest';
    }

    // Get endpoint
    const endpoint = req.originalUrl || req.url;

    // Get method
    const method = req.method;

    // Get user agent
    const userAgent = req.headers['user-agent'];

    // Save log to database (async, don't wait for it)
    Log.create({
      api_key,
      ip,
      endpoint,
      timestamp: new Date(),
      method,
      userAgent
    }).then(() => {
      // Invalidate usage cache when new log is created
      // This ensures cache freshness after updates
      CacheService.invalidateUsageCache().catch((error: Error) => {
        console.error('Error invalidating usage cache:', error);
      });

      // Notify other services via Pub/Sub about usage data update
      PubSubService.notifyUsageUpdate('log_created', {
        api_key,
        endpoint,
        timestamp: new Date().toISOString()
      }).catch((error: Error) => {
        console.error('Error publishing usage update:', error);
      });
    }).catch((error: Error) => {
      console.error('Error saving log to database:', error);
    });

    next();
  } catch (error) {
    console.error('Error in request logger middleware:', error);
    next();
  }
};

export default requestLogger;

