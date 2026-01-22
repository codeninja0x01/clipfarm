// src/api/db/redis.ts
import IORedis from 'ioredis';

/**
 * Redis connection configured for BullMQ compatibility.
 *
 * CRITICAL: maxRetriesPerRequest must be null for BullMQ workers.
 * See RESEARCH.md Pitfall 2 for details.
 */
export const redisConnection = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,  // REQUIRED for BullMQ workers
  enableReadyCheck: false,     // Don't block on ready check
  retryStrategy: (times) => {
    // Exponential backoff capped at 20 seconds
    const delay = Math.min(times * 1000, 20000);
    console.log(`Redis connection retry #${times}, waiting ${delay}ms`);
    return delay;
  },
});

redisConnection.on('error', (err) => {
  console.error('Redis connection error:', err.message);
});

redisConnection.on('connect', () => {
  console.log('Redis connected');
});

/**
 * Test Redis connectivity - useful for health checks.
 */
export async function testRedisConnection(): Promise<boolean> {
  try {
    const result = await redisConnection.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
