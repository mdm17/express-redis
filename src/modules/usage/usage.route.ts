import { Router } from 'express';
import { getDailyUsage, getTopClients } from './usage.controller';
import { authenticate } from '../../middleware/auth';
import cacheMiddleware from '../../middleware/cache';

const router = Router();

/**
 * @swagger
 * /api/usage/daily:
 *   get:
 *     summary: Fetch total daily requests per client for the last 7 days
 *     tags: [Usage]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: token
 *         schema:
 *           type: string
 *         description: JWT token (alternative to Authorization header)
 *     responses:
 *       200:
 *         description: Daily usage statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         period:
 *                           type: string
 *                           example: last_7_days
 *                         summary:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               client_id:
 *                                 type: string
 *                               client_name:
 *                                 type: string
 *                               daily_usage:
 *                                 type: array
 *                                 items:
 *                                   type: object
 *                                   properties:
 *                                     date:
 *                                       type: string
 *                                       format: date
 *                                     total_requests:
 *                                       type: integer
 *                         total_clients:
 *                           type: integer
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/usage/daily', authenticate, cacheMiddleware, getDailyUsage);

/**
 * @swagger
 * /api/usage/top:
 *   get:
 *     summary: Fetch top 3 clients with the highest total requests in the last 24 hours
 *     tags: [Usage]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: token
 *         schema:
 *           type: string
 *         description: JWT token (alternative to Authorization header)
 *     responses:
 *       200:
 *         description: Top clients statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         period:
 *                           type: string
 *                           example: last_24_hours
 *                         top_clients:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               rank:
 *                                 type: integer
 *                               client_id:
 *                                 type: string
 *                               client_name:
 *                                 type: string
 *                               email:
 *                                 type: string
 *                               total_requests:
 *                                 type: integer
 *                         total_clients:
 *                           type: integer
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/usage/top', authenticate, cacheMiddleware, getTopClients);

export default router;

