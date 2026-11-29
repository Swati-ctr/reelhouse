
import { createClient } from "redis";

const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://127.0.0.1:6379"
});

redisClient.on("error", (err) => {
  console.error("Redis error:", err);
});

export async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log("Redis connected successfully");
  }
}


export async function clearTasteSearchCache() {
  for await (const batch of redisClient.scanIterator({
    MATCH: "taste:*",
    COUNT: 100
  })) {
    const keys = Array.isArray(batch) ? batch : [batch];

    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  }

  console.log("Taste Search cache cleared");
}

export default redisClient;
