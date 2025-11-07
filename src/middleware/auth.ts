import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractToken } from '../utils/jwt';
import User from '../models/User';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    client_id: string;
    email: string;
    name: string;
    api_key: string;
  };
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get token from multiple sources (case-insensitive header check)
    const authHeaderValue = 
      req.headers.authorization || 
      req.headers.Authorization || 
      req.headers['authorization'] ||
      req.headers['Authorization'];
    
    // Handle case where header might be array
    const authHeader = Array.isArray(authHeaderValue) 
      ? authHeaderValue[0] 
      : authHeaderValue;
    
    const tokenFromHeader = extractToken(authHeader);
    const tokenFromQuery = typeof req.query.token === 'string' ? req.query.token.trim() : undefined;
    const token = tokenFromHeader || tokenFromQuery;

    // Validate token exists and is not empty
    if (!token || token.trim().length === 0) {
      res.status(401).json({
        status: 'error',
        message: 'Authentication token is required'
      });
      return;
    }

    // Verify token format (basic check)
    const trimmedToken = token.trim();
    if (trimmedToken.length < 10) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid token format'
      });
      return;
    }

    // Verify token
    const decoded = verifyToken(trimmedToken);
    if (!decoded) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid or expired token'
      });
      return;
    }

    // Get user from database
    const user = await User.findByPk(decoded.id);
    if (!user) {
      res.status(401).json({
        status: 'error',
        message: 'User not found'
      });
      return;
    }

    // Verify client_id matches (additional security)
    if (user.client_id !== decoded.client_id) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid token'
      });
      return;
    }

    // Attach user to request
    req.user = {
      id: user.id,
      client_id: user.client_id,
      email: user.email,
      name: user.name,
      api_key: user.api_key
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({
      status: 'error',
      message: 'Authentication failed'
    });
  }
};

