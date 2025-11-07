import CacheService from './cache.service';
import PubSubService from './pubsub.service';
import { Op, QueryTypes } from 'sequelize';
import sequelize from '../config/database';
import User from '../models/User';

/**
 * Cache prefetch service for /api/usage/top endpoint
 * Ensures data is always fresh without making unnecessary database calls
 */
export class CachePrefetchService {
  private static prefetchInterval: NodeJS.Timeout | null = null;
  private static readonly PREFETCH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
  private static readonly USAGE_UPDATES_CHANNEL = 'usage:updates';
  private static isSubscribed: boolean = false;

  /**
   * Fetch top clients data (used for prefetching)
   */
  private static async fetchTopClientsData(): Promise<any> {
    try {
      // Calculate date 24 hours ago
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

      // Query top clients by total requests
      const topClients = await sequelize.query(`
        SELECT 
          api_key,
          COUNT(id)::integer as total_requests
        FROM logs
        WHERE timestamp >= :twentyFourHoursAgo
        GROUP BY api_key
        ORDER BY COUNT(id) DESC
        LIMIT 3
      `, {
        replacements: { twentyFourHoursAgo },
        type: QueryTypes.SELECT
      });

      // Get user information
      const apiKeys = topClients.map((item: any) => item.api_key);
      const users = await User.findAll({
        where: {
          api_key: {
            [Op.in]: apiKeys
          }
        },
        attributes: ['api_key', 'client_id', 'name', 'email']
      });

      // Create map for quick lookup
      const userMap = new Map(users.map(user => [user.api_key, user]));

      // Format response
      const result = topClients.map((item: any, index: number) => {
        const user = userMap.get(item.api_key);
        return {
          rank: index + 1,
          client_id: user?.client_id || 'unknown',
          client_name: user?.name || 'Unknown',
          email: user?.email || 'N/A',
          total_requests: parseInt(item.total_requests) || 0
        };
      });

      return {
        status: 'success',
        data: {
          period: 'last_24_hours',
          top_clients: result,
          total_clients: result.length
        }
      };
    } catch (error) {
      console.error('Error fetching top clients data for prefetch:', error);
      // Return empty data structure instead of throwing
      return {
        status: 'success',
        data: {
          period: 'last_24_hours',
          top_clients: [],
          total_clients: 0
        }
      };
    }
  }

  /**
   * Prefetch cache for /api/usage/top endpoint
   */
  static async prefetchTopClients(): Promise<void> {
    try {
      const cacheKey = 'usage:/usage/top:{}';
      const data = await this.fetchTopClientsData();
      await CacheService.set(cacheKey, data, 3600); // 1 hour TTL
      console.log('Cache prefetched for /api/usage/top');
    } catch (error) {
      console.error('Cache prefetch failed for /api/usage/top:', error);
    }
  }

  /**
   * Handle usage update messages from Pub/Sub
   * Triggers prefetch when new log is created
   */
  private static async handleUsageUpdate(message: any): Promise<void> {
    try {
      // Check if message is about log creation
      if (message.event === 'log_created') {
        console.log('Usage update received, refreshing cache prefetch...');
        // Trigger prefetch to update cache with fresh data
        await this.prefetchTopClients();
      }
    } catch (error) {
      console.error('Error handling usage update:', error);
    }
  }

  /**
   * Subscribe to usage updates channel
   */
  private static async subscribeToUpdates(): Promise<void> {
    if (this.isSubscribed) {
      return;
    }

    try {
      const subscribed = await PubSubService.subscribe(
        this.USAGE_UPDATES_CHANNEL,
        (message) => {
          this.handleUsageUpdate(message);
        }
      );

      if (subscribed) {
        this.isSubscribed = true;
        console.log('Subscribed to usage updates channel for cache prefetch');
      }
    } catch (error) {
      console.error('Failed to subscribe to usage updates:', error);
    }
  }

  /**
   * Unsubscribe from usage updates channel
   */
  private static async unsubscribeFromUpdates(): Promise<void> {
    if (!this.isSubscribed) {
      return;
    }

    try {
      await PubSubService.unsubscribe(this.USAGE_UPDATES_CHANNEL);
      this.isSubscribed = false;
      console.log('Unsubscribed from usage updates channel');
    } catch (error) {
      console.error('Failed to unsubscribe from usage updates:', error);
    }
  }

  /**
   * Start automatic prefetching for /api/usage/top
   */
  static startPrefetch(): void {
    // Prefetch immediately on start
    this.prefetchTopClients();

    // Subscribe to usage updates to refresh cache on new logs
    this.subscribeToUpdates();

    // Then prefetch every 5 minutes
    this.prefetchInterval = setInterval(() => {
      this.prefetchTopClients();
    }, this.PREFETCH_INTERVAL_MS);

    console.log('Cache prefetch service started for /api/usage/top');
  }

  /**
   * Stop automatic prefetching
   */
  static stopPrefetch(): void {
    if (this.prefetchInterval) {
      clearInterval(this.prefetchInterval);
      this.prefetchInterval = null;
    }

    // Unsubscribe from updates
    this.unsubscribeFromUpdates();

    console.log('Cache prefetch service stopped');
  }
}

export default CachePrefetchService;

