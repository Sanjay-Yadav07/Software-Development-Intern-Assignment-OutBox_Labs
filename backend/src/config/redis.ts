import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

export const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times: number) {
    // Reconnect every 5 seconds if disconnected
    return Math.min(times * 1000, 5000);
  },
};

export const redisConnection = new Redis(redisConfig);

let redisConnected = false;
let loggedErrorOnce = false;

redisConnection.on('connect', () => {
  redisConnected = true;
  loggedErrorOnce = false;
  console.log('[Redis] Connected to Redis server.');
});

redisConnection.on('error', (err) => {
  redisConnected = false;
  if (!loggedErrorOnce) {
    console.warn(`[Redis] Connection warning: Could not connect to Redis at ${redisConfig.host}:${redisConfig.port}. DB persistent fallback engine will handle jobs.`);
    loggedErrorOnce = true;
  }
});

export function isRedisAvailable(): boolean {
  return redisConnected;
}
