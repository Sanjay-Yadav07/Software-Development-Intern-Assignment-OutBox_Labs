import { redisConnection, isRedisAvailable } from '../config/redis';
import { db } from '../config/db';

export interface RateLimitCheckResult {
  allowed: boolean;
  currentCount: number;
  limit: number;
  msUntilNextHour: number;
  nextHourStartTime: Date;
}

/**
 * Checks and increments hourly email sending quota for a sender using Redis (or DB fallback).
 */
export async function checkAndIncrementHourlyRateLimit(
  senderEmail: string,
  hourlyLimit: number
): Promise<RateLimitCheckResult> {
  const now = new Date();

  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  const hour = String(now.getUTCHours()).padStart(2, '0');

  const nextHourStartTime = new Date(Date.UTC(year, now.getUTCMonth(), now.getUTCDate(), now.getUTCHours() + 1, 0, 0, 0));
  const msUntilNextHour = Math.max(1000, nextHourStartTime.getTime() - now.getTime());

  if (isRedisAvailable()) {
    try {
      const redisKey = `rate_limit:${senderEmail}:${year}-${month}-${day}-${hour}`;
      const currentCountStr = await redisConnection.get(redisKey);
      const currentCount = currentCountStr ? parseInt(currentCountStr, 10) : 0;

      if (currentCount >= hourlyLimit) {
        return {
          allowed: false,
          currentCount,
          limit: hourlyLimit,
          msUntilNextHour,
          nextHourStartTime,
        };
      }

      const multi = redisConnection.multi();
      multi.incr(redisKey);
      multi.expire(redisKey, 7200);
      const results = await multi.exec();
      const newCount = results && results[0] && results[0][1] ? (results[0][1] as number) : currentCount + 1;

      return {
        allowed: true,
        currentCount: newCount,
        limit: hourlyLimit,
        msUntilNextHour,
        nextHourStartTime,
      };
    } catch (e) {
      // Fallback to DB check
    }
  }

  // Database-backed rate limit counter fallback
  const startOfHour = new Date(Date.UTC(year, now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), 0, 0, 0));
  const endOfHour = nextHourStartTime;

  const currentCount = await db.emailJob.count({
    where: {
      senderEmail,
      status: 'SENT',
      sentAt: {
        gte: startOfHour,
        lt: endOfHour,
      },
    },
  });

  if (currentCount >= hourlyLimit) {
    return {
      allowed: false,
      currentCount,
      limit: hourlyLimit,
      msUntilNextHour,
      nextHourStartTime,
    };
  }

  return {
    allowed: true,
    currentCount: currentCount + 1,
    limit: hourlyLimit,
    msUntilNextHour,
    nextHourStartTime,
  };
}
