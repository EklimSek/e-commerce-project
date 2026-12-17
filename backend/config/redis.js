import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

// Fail a command after 1 retry instead of 20, so requests don't hang
// for seconds when Redis is down
const redis = new Redis(process.env.UPSTASH_REDIS_URL, { maxRetriesPerRequest: 1 });

// Without this handler, ioredis prints "Unhandled error event" on every retry
redis.on("error", (error) => console.log("Redis error:", error.message));

export default redis;
