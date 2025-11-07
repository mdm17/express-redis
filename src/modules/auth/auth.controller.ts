import { Request, Response } from 'express';
import User from '../../models/User';
import { generateApiKey, generateClientId } from '../../utils/generateApiKey';
import { generateToken } from '../../utils/jwt';
import { AuthRequest } from '../../middleware/auth';

/**
 * Register a new user
 * POST /api/auth/register
 * Body: { name, email }
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email } = req.body;

    // Validation - Check if fields exist
    if (!name || !email) {
      res.status(400).json({
        status: 'error',
        message: 'Name and email are required'
      });
      return;
    }

    // Trim and validate input
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    // Validate name
    if (trimmedName.length === 0) {
      res.status(400).json({
        status: 'error',
        message: 'Name cannot be empty'
      });
      return;
    }

    if (trimmedName.length < 2) {
      res.status(400).json({
        status: 'error',
        message: 'Name must be at least 2 characters long'
      });
      return;
    }

    if (trimmedName.length > 100) {
      res.status(400).json({
        status: 'error',
        message: 'Name must not exceed 100 characters'
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      res.status(400).json({
        status: 'error',
        message: 'Invalid email format'
      });
      return;
    }

    // Check if email already exists
    const existingUser = await User.findOne({ where: { email: trimmedEmail } });
    if (existingUser) {
      res.status(409).json({
        status: 'error',
        message: 'Email already registered'
      });
      return;
    }

    // Generate client_id and api_key
    const client_id = generateClientId();
    const api_key = generateApiKey();

    // Create user
    const user = await User.create({
      client_id,
      name: trimmedName,
      email: trimmedEmail,
      api_key
    });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        id: user.id,
        client_id: user.client_id,
        name: user.name,
        email: user.email,
        api_key: user.api_key // In production, you might want to hide this
      }
    });
  } catch (error: any) {
    console.error('Register error:', error);
    
    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const errors = error.errors || [];
      const errorMessages = errors.map((e: any) => e.message).join(', ');
      res.status(400).json({
        status: 'error',
        message: errorMessages || 'Validation error'
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
};

/**
 * Login user
 * POST /api/auth/login
 * Body: { client_id, api_key } OR { email, api_key }
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { client_id, email, api_key } = req.body;

    // Validation - Check if api_key exists
    if (!api_key) {
      res.status(400).json({
        status: 'error',
        message: 'API key is required'
      });
      return;
    }

    // Validate api_key format (should be a string)
    if (typeof api_key !== 'string' || api_key.trim().length === 0) {
      res.status(400).json({
        status: 'error',
        message: 'API key must be a valid non-empty string'
      });
      return;
    }

    // Check if either client_id or email is provided
    if (!client_id && !email) {
      res.status(400).json({
        status: 'error',
        message: 'Either client_id or email is required'
      });
      return;
    }

    // Validate email format if email is provided
    if (email && typeof email === 'string') {
      const trimmedEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        res.status(400).json({
          status: 'error',
          message: 'Invalid email format'
        });
        return;
      }
    }

    // Prepare where clause
    const trimmedApiKey = api_key.trim();
    const whereClause: any = { api_key: trimmedApiKey };
    
    if (client_id) {
      const trimmedClientId = typeof client_id === 'string' ? client_id.trim() : client_id;
      if (trimmedClientId.length === 0) {
        res.status(400).json({
          status: 'error',
          message: 'Client ID cannot be empty'
        });
        return;
      }
      whereClause.client_id = trimmedClientId;
    } else if (email) {
      whereClause.email = email.trim().toLowerCase();
    }

    // Find user by client_id or email
    const user = await User.findOne({ where: whereClause });

    if (!user) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      client_id: user.client_id,
      email: user.email
    });

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        id: user.id,
        client_id: user.client_id,
        name: user.name,
        email: user.email,
        token: token
      }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    
    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError') {
      res.status(400).json({
        status: 'error',
        message: 'Validation error'
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
};

/**
 * Get user profile
 * GET /api/auth/profile
 * Requires: JWT token in Authorization header (Bearer token)
 * Protected by authenticate middleware
 */
export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // User is already attached by authentication middleware
    if (!req.user) {
      res.status(401).json({
        status: 'error',
        message: 'Unauthorized'
      });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: {
        id: req.user.id,
        client_id: req.user.client_id,
        name: req.user.name,
        email: req.user.email
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
};

