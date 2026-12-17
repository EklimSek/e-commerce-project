import redis from "../config/redis.js";

// Versioned cache keys: every product key includes the current version,
// so bumping the version makes all old entries unreachable at once.
// Unlike KEYS product:*, this never scans Redis and never blocks it.
// Old entries simply expire on their TTL.
// Redis is only a cache here: if it's down, every function below skips
// the cache and products load straight from MongoDB.
const VERSION_KEY = "products:version";
export const PRODUCT_CACHE_TTL = 3600; // 1 hour

// Returns null if Redis is down, which means "don't use the cache"
export const productCacheKey = async (...parts) => {
  try {
    const version = (await redis.get(VERSION_KEY)) || "0";
    return `product:v${version}:${parts.join(":")}`;
  } catch {
    return null;
  }
};

export const readCache = async (key) => {
  if (!key) return null;
  try {
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
};

export const writeCache = async (key, data) => {
  if (!key) return;
  try {
    await redis.set(key, JSON.stringify(data), "EX", PRODUCT_CACHE_TTL);
  } catch (error) {
    console.log("Cache write failed:", error.message);
  }
};

export const invalidateProductCache = async () => {
  try {
    await redis.incr(VERSION_KEY);
  } catch (error) {
    console.log("Cache invalidate failed:", error.message);
  }
};
