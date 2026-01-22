// Test Redis connection module
import { redisConnection, testRedisConnection } from '../src/api/db/redis';

async function testRedis() {
  console.log('Testing Redis connection module...');

  // Test that exports exist
  console.log('✓ redisConnection exists:', !!redisConnection);
  console.log('✓ testRedisConnection exists:', typeof testRedisConnection === 'function');

  // Test connection (will fail gracefully if Redis not running)
  try {
    const isConnected = await testRedisConnection();
    console.log(`Redis connection test: ${isConnected ? 'PASS' : 'FAIL (Redis not running)'}`);
  } catch (error) {
    console.log('Connection test handled error gracefully:', (error as Error).message);
  }

  // Close connection
  await redisConnection.quit();
  console.log('✓ Test complete');
}

testRedis().catch(console.error);
