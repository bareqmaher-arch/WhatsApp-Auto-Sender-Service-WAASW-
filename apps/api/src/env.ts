import "dotenv/config";

export const env = {
  port: Number(process.env.API_PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-insecure-secret",
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  gatewayUrl: process.env.GATEWAY_URL ?? "http://localhost:4001",
  internalToken: process.env.INTERNAL_TOKEN ?? "change-me-internal-token",
  uploadDir: process.env.UPLOAD_DIR ?? "./uploads",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  sendMinDelayMs: Number(process.env.SEND_MIN_DELAY_MS ?? 4000),
  sendMaxDelayMs: Number(process.env.SEND_MAX_DELAY_MS ?? 12000),
  dailySendLimit: Number(process.env.DAILY_SEND_LIMIT ?? 200),
};
