import { Router } from 'express';
import { logger } from './log.controller';
import requestLogger from '../../middleware/logger';

const router = Router();

/**
 * @swagger
 * /api/logs:
 *   post:
 *     summary: Log a request
 *     description: |
 *       Record a request log entry. The endpoint automatically extracts information from the request:
 *       - IP address from request headers or connection
 *       - API key from JWT token, Authorization header, or x-api-key header
 *       - Endpoint path from request URL
 *       - HTTP method from request
 *       - User agent from request headers
 *       - Timestamp (automatically set to current time)
 *       
 *       Request body is optional. If provided, it will be logged but all log data is extracted from the request itself.
 *     tags: [Log]
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Optional request body (data is extracted from request automatically)
 *             properties:
 *               endpoint:
 *                 type: string
 *                 description: Optional endpoint override (defaults to request URL)
 *                 example: /api/usage/top
 *               method:
 *                 type: string
 *                 description: Optional method override (defaults to request method)
 *                 enum: [GET, POST, PUT, DELETE, PATCH]
 *                 example: GET
 *               timestamp:
 *                 type: string
 *                 format: date-time
 *                 description: Optional timestamp override (defaults to current time)
 *                 example: 2024-01-15T10:30:45.123Z
 *     parameters:
 *       - in: header
 *         name: Authorization
 *         required: false
 *         schema:
 *           type: string
 *         description: JWT token for authentication (Bearer token)
 *       - in: header
 *         name: x-api-key
 *         required: false
 *         schema:
 *           type: string
 *         description: API key for authentication (alternative to JWT)
 *     responses:
 *       200:
 *         description: Request logged successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: request recorded successfully
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               status: error
 *               message: Too many requests. Maximum 5 requests per minute per endpoint.
 *               retryAfter: 45
 */
router.post('/logs', requestLogger, logger);

export default router;