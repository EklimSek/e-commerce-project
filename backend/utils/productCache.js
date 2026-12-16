import redis from "../config/redis.js";

// Versioned cache keys: every product key includes the current version,
// so bumping the version makes all old entries unreachable at once.
// Unlike KEYS product:*, this never scans Redis and never blocks it.
// Old entries simply expire on their TTL.
const VERSION_KEY = "products:version";
export const PRODUCT_CACHE_TTL = 3600; // 1 hour

const getVersion = async () => (await redis.get(VERSION_KEY)) || "0";

export const productCacheKey = async (...parts) =>
  `product:v${await getVersion()}:${parts.join(":")}`;

export const invalidateProductCache = () => redis.incr(VERSION_KEY);
