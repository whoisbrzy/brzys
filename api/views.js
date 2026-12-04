export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!redisUrl || !redisToken) {
    return res.status(503).json({ error: "View counter is not configured" });
  }

  try {
    const response = await fetch(`${redisUrl.replace(/\/$/, "")}/incr/pageviews`, {
      headers: {
        Authorization: `Bearer ${redisToken}`
      }
    });

    if (!response.ok) {
      throw new Error("Redis request failed");
    }

    const data = await response.json();
    return res.status(200).json({ views: data.result });
  } catch (error) {
    console.error("View counter error:", error);
    return res.status(500).json({ error: "Unable to update view count" });
  }
}
