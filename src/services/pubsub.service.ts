import Redis from 'ioredis';
import redisClient from '../config/redis';

// Redis Pub/Sub service for real-time updates
export class PubSubService {
  private static publisher: Redis | null = null;
  private static subscriber: Redis | null = null;

  /**
   * Initialize Pub/Sub clients
   */
  static async initialize(): Promise<void> {
    try {
      // Create separate connections for pub/sub
      // Publisher uses the main redisClient
      this.publisher = redisClient;

      // Create subscriber connection (duplicate for pub/sub pattern)
      this.subscriber = redisClient.duplicate();
      
      // Connect subscriber if not already connected
      if (this.subscriber.status !== 'ready') {
        await this.subscriber.connect();
      }

      console.log('Redis Pub/Sub initialized');
    } catch (error) {
      console.error('Failed to initialize Redis Pub/Sub:', error);
      // Continue without Pub/Sub if Redis is unavailable
    }
  }

  /**
   * Publish message to channel
   */
  static async publish(channel: string, message: any): Promise<boolean> {
    try {
      if (!this.publisher) {
        await this.initialize();
      }

      if (this.publisher) {
        const isAvailable = await this.publisher.ping();
        if (isAvailable === 'PONG') {
          await this.publisher.publish(channel, JSON.stringify(message));
          console.log(`Published message to channel: ${channel}`);
          return true;
        }
      }
    } catch (error) {
      console.error(`Failed to publish to channel ${channel}:`, error);
    }
    return false;
  }

  /**
   * Subscribe to channel
   */
  static async subscribe(channel: string, callback: (message: any) => void): Promise<boolean> {
    try {
      if (!this.subscriber) {
        await this.initialize();
      }

      if (this.subscriber) {
        await this.subscriber.subscribe(channel);
        this.subscriber.on('message', (receivedChannel, message) => {
          if (receivedChannel === channel) {
            try {
              const parsedMessage = JSON.parse(message);
              callback(parsedMessage);
            } catch (error) {
              callback(message);
            }
          }
        });
        console.log(`Subscribed to channel: ${channel}`);
        return true;
      }
    } catch (error) {
      console.error(`Failed to subscribe to channel ${channel}:`, error);
    }
    return false;
  }

  /**
   * Unsubscribe from channel
   */
  static async unsubscribe(channel: string): Promise<boolean> {
    try {
      if (this.subscriber) {
        await this.subscriber.unsubscribe(channel);
        console.log(`Unsubscribed from channel: ${channel}`);
        return true;
      }
    } catch (error) {
      console.error(`Failed to unsubscribe from channel ${channel}:`, error);
    }
    return false;
  }

  /**
   * Notify other services when usage data is updated
   */
  static async notifyUsageUpdate(event: string, data: any): Promise<boolean> {
    return this.publish('usage:updates', {
      event,
      data,
      timestamp: new Date().toISOString()
    });
  }
}

export default PubSubService;

