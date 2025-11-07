import { Request, Response } from 'express';
import { Op, QueryTypes } from 'sequelize';
import sequelize from '../../config/database';
import Log from '../../models/Log';
import User from '../../models/User';
import PubSubService from '../../services/pubsub.service';

/**
 * Get daily usage statistics per client for the last 7 days
 * GET /api/usage/daily
 */
export const getDailyUsage = async (req: Request, res: Response): Promise<void> => {
  try {
    // No input validation needed for this endpoint as it doesn't accept parameters
    // All data is calculated from logs table
    
    // Calculate date 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Query daily requests per client (api_key)
    // PostgreSQL uses DATE() function or ::date cast
    const dailyUsage = await sequelize.query(`
      SELECT 
        api_key,
        DATE(timestamp) as date,
        COUNT(id) as total_requests
      FROM logs
      WHERE timestamp >= :sevenDaysAgo
      GROUP BY api_key, DATE(timestamp)
      ORDER BY DATE(timestamp) DESC, api_key ASC
    `, {
      replacements: { sevenDaysAgo },
      type: QueryTypes.SELECT
    });

    // Get user information for each api_key
    const apiKeys = [...new Set(dailyUsage.map((item: any) => item.api_key))];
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

    // Format response - group by client_id and date
    const formattedData = (dailyUsage as any[]).map((item: any) => {
      const user = userMap.get(item.api_key);
      return {
        date: item.date,
        client_id: user?.client_id || 'unknown',
        client_name: user?.name || 'Unknown',
        api_key: item.api_key,
        total_requests: parseInt(item.total_requests) || 0
      };
    });

    // Group by client_id for better structure
    const groupedByClient: Record<string, any[]> = {};
    formattedData.forEach((item) => {
      if (!groupedByClient[item.client_id]) {
        groupedByClient[item.client_id] = [];
      }
      groupedByClient[item.client_id].push({
        date: item.date,
        total_requests: item.total_requests
      });
    });

    // Sort daily_usage by date descending
    const result = Object.keys(groupedByClient).map(client_id => {
      const clientData = formattedData.find(d => d.client_id === client_id);
      const sortedDailyUsage = groupedByClient[client_id].sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      return {
        client_id,
        client_name: clientData?.client_name || 'Unknown',
        daily_usage: sortedDailyUsage
      };
    });

    res.status(200).json({
      status: 'success',
      data: {
        period: 'last_7_days',
        summary: result,
        total_clients: result.length
      }
    });
  } catch (error: any) {
    console.error('Get daily usage error:', error);
    
    // Handle database errors
    if (error.name === 'SequelizeDatabaseError') {
      res.status(500).json({
        status: 'error',
        message: 'Database error occurred'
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
 * Get top 3 clients with highest total requests in the last 24 hours
 * GET /api/usage/top
 */
export const getTopClients = async (req: Request, res: Response): Promise<void> => {
  try {
    // No input validation needed for this endpoint as it doesn't accept parameters
    // All data is calculated from logs table
    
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

    res.status(200).json({
      status: 'success',
      data: {
        period: 'last_24_hours',
        top_clients: result,
        total_clients: result.length
      }
    });
  } catch (error: any) {
    console.error('Get top clients error:', error);
    
    // Handle database errors
    if (error.name === 'SequelizeDatabaseError') {
      res.status(500).json({
        status: 'error',
        message: 'Database error occurred'
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
};

