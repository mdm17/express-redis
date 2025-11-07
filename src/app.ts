import express, { Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import requestLogger from './middleware/logger';
import { rateLimit } from './middleware/rateLimit';
import { loadRoutes } from './utils/loadRoutes';
import { swaggerSpec } from './config/swagger';

const app = express();

// Trust proxy to get correct client IP
app.set('trust proxy', true);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
// Disable "Try it out" feature in production or when running from build
const isProduction = process.env.NODE_ENV === 'production';
const isBuild = __dirname.includes('dist') || __filename.includes('dist');
const disableTryItOut = isProduction || isBuild;

// CSS to hide "Try it out" buttons in production/build
const customCss = disableTryItOut
  ? `
    .swagger-ui .topbar { display: none; }
    .swagger-ui .try-out { display: none !important; }
    .swagger-ui .btn.try-out__btn { display: none !important; }
    .swagger-ui .execute-wrapper { display: none !important; }
  `
  : '.swagger-ui .topbar { display: none; }';

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: customCss,
  customSiteTitle: 'API Documentation',
  swaggerOptions: {
    persistAuthorization: true,
    // Disable "Try it out" button in production/build
    supportedSubmitMethods: disableTryItOut ? [] : ['get', 'post', 'put', 'delete', 'patch']
  }
}));

// Request logging middleware
// app.use(requestLogger);

// Rate limiting middleware for all API routes
// Limits each user to 5 requests per minute per endpoint
app.use('/api', rateLimit);

// Public routes (no /api prefix)
/**
 * @swagger
 * /:
 *   get:
 *     summary: Welcome message
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Welcome message
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Welcome to Express TypeScript API
 *                 status:
 *                   type: string
 *                   example: success
 */
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Welcome to Express TypeScript API',
    status: 'success'
  });
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: 2024-01-15T10:30:45.123Z
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// API routes with /api prefix - automatically loaded from modules directory
const routes = loadRoutes('./modules');
routes.forEach(route => {
  app.use('/api', route);
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    message: 'Route not found',
    status: 'error'
  });
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: Function) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Internal server error',
    status: 'error'
  });
});

export default app;