// F-11: Redis-backed sliding-window rate limiter (shared across instances).
// Uses node-redis eval() with a Lua script matching eduspark's algorithm:
//   - check-BEFORE-add (rejected requests don't inflate the counter)
//   - atomic in Redis (single-threaded Lua)
//   - fail-open on Redis errors (availability > strict enforcement)

import type { RedisClientType } from "redis";
import { logger } from "./logger";

const SLIDING_WINDOW_LUA = `
local key         = KEYS[1]
local now         = tonumber(ARGV[1])
local windowStart = tonumber(ARGV[2])
local limit       = tonumber(ARGV[3])
local ttlSec      = tonumber(ARGV[4])
local member      = ARGV[5]

redis.call('ZREMRANGEBYSCORE', key, 0, windowStart)
local count = redis.call('ZCARD', key)

if count >= limit then
  return {0, count}
end

redis.call('ZADD', key, now, member)
redis.call('EXPIRE', key, ttlSec)
return {1, count + 1}
`;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export interface RateLimiter {
  check(userId: string): Promise<RateLimitResult>;
}

export function createRedisRateLimiter(
  client: RedisClientType,
  opts: { maxMessages: number; windowSec: number }
): RateLimiter {
  const { maxMessages, windowSec } = opts;
  const windowMs = windowSec * 1000;

  return {
    async check(userId: string): Promise<RateLimitResult> {
      const now = Date.now();
      const windowStart = now - windowMs;
      const key = `ratelimit:chat-msg:${userId}`;
      const member = `${now}-${Math.random().toString(36).slice(2, 9)}`;

      try {
        const result = (await client.eval(SLIDING_WINDOW_LUA, {
          keys: [key],
          arguments: [
            String(now),
            String(windowStart),
            String(maxMessages),
            String(windowSec),
            member,
          ],
        })) as number[];

        const allowedFlag = Number(result[0]) === 1;
        if (allowedFlag) {
          return { allowed: true };
        }
        return { allowed: false, retryAfterSeconds: windowSec };
      } catch (err) {
        // Fail-open: allow message if Redis is unavailable.
        logger.warn("Rate limit check failed — allowing message (fail-open)", {
          userId,
          error: err instanceof Error ? err.message : "unknown",
        });
        return { allowed: true };
      }
    },
  };
}