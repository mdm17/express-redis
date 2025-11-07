import crypto from 'crypto';

/**
 * Generate a secure API key
 * Format: prefix_timestamp_random
 */
export const generateApiKey = (): string => {
  const prefix = 'sk';
  const timestamp = Date.now().toString(36);
  const randomBytes = crypto.randomBytes(16).toString('hex');
  return `${prefix}_${timestamp}_${randomBytes}`;
};

/**
 * Generate a client ID
 * Format: client_timestamp_random
 */
export const generateClientId = (): string => {
  const prefix = 'client';
  const timestamp = Date.now().toString(36);
  const randomBytes = crypto.randomBytes(12).toString('hex');
  return `${prefix}_${timestamp}_${randomBytes}`;
};

