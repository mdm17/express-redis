import dotenv from 'dotenv';
import http from 'http';
import app from './app';
import sequelize from './config/database';
import { runMigrations } from './migrations/migrate';
import PubSubService from './services/pubsub.service';
import CachePrefetchService from './services/cache-prefetch.service';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;

// Initialize database connection
const initializeDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
    
    // Skip migrations in production or when running from build
    // Migrations should be run manually in production using: npm run migrate
    const isProduction = process.env.NODE_ENV === 'production';
    // Check if running from dist folder (build output)
    const isBuild = __dirname.includes('dist') || __filename.includes('dist');
    
    if (!isProduction && !isBuild) {
      // Run migrations only in development mode
      await runMigrations();
    } else {
      console.log('Skipping migrations (production mode or running from build). Run migrations manually with: npm run migrate');
    }
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

// Initialize Redis services
const initializeRedisServices = async () => {
  try {
    // Initialize Pub/Sub service
    await PubSubService.initialize();
    
    // Start cache prefetch for /api/usage/top endpoint
    CachePrefetchService.startPrefetch();
    
    console.log('Redis services initialized successfully.');
  } catch (error) {
    console.error('Error initializing Redis services:', error);
    // Continue even if Redis fails (fallback to LRU cache)
  }
};

// Start server
const startServer = async () => {
  await initializeDatabase();
  await initializeRedisServices();
  
  const server = http.createServer(app);
  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    CachePrefetchService.stopPrefetch();
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT signal received: closing HTTP server');
    CachePrefetchService.stopPrefetch();
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  });
};

startServer();

