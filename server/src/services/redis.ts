import { createClient } from 'redis';

// Single client for reads/writes
export const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Separate pub/sub clients required by Redis adapter
export const redisPubClient = redisClient.duplicate();
export const redisSubClient = redisClient.duplicate();

export async function connectRedis(): Promise<void> {
    await Promise.all([
        redisClient.connect(),
        redisPubClient.connect(),
        redisSubClient.connect()
    ]);
    console.log('✅ Redis connected');

    redisClient.on('error', (err) => console.error('Redis error:', err));
}
