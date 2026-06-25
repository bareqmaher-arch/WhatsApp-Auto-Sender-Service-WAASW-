import "./loadenv.js";
import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { prisma } from "@waasw/db";
import {
  GatewayClient,
  SEND_QUEUE,
  randomDelay,
  sleep,
  type SendJobData,
  type OutgoingMedia,
  type MediaKind,
} from "@waasw/shared";

const env = {
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  gatewayUrl: process.env.GATEWAY_URL ?? "http://localhost:4001",
  internalToken: process.env.INTERNAL_TOKEN ?? "change-me-internal-token",
  minDelay: Number(process.env.SEND_MIN_DELAY_MS ?? 4000),
  maxDelay: Number(process.env.SEND_MAX_DELAY_MS ?? 12000),
  dailyLimit: Number(process.env.DAILY_SEND_LIMIT ?? 200),
};

const connection = new Redis(env.redisUrl, { maxRetriesPerRequest: null });
const gateway = new GatewayClient(env.gatewayUrl, env.internalToken);

function mediaKind(type: string): MediaKind {
  if (type === "IMAGE") return "IMAGE";
  if (type === "VIDEO") return "VIDEO";
  return "DOCUMENT";
}

async function countSentToday(userId: string): Promise<number> {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  return prisma.messageLog.count({
    where: {
      status: "SENT",
      sentAt: { gte: since },
      scheduledMessage: { userId },
    },
  });
}

async function processSend(data: SendJobData) {
  const msg = await prisma.scheduledMessage.findUnique({
    where: { id: data.scheduledMessageId },
    include: { mediaAsset: true, logs: true },
  });
  if (!msg) return;
  if (msg.status === "CANCELLED") {
    console.log(`[worker] ${msg.id} cancelled, skipping`);
    return;
  }

  await prisma.scheduledMessage.update({
    where: { id: msg.id },
    data: { status: "SENDING" },
  });

  const media: OutgoingMedia | null = msg.mediaAsset
    ? {
        path: msg.mediaAsset.path,
        kind: mediaKind(msg.mediaAsset.type),
        mimeType: msg.mediaAsset.mimeType,
        fileName: msg.mediaAsset.fileName ?? undefined,
      }
    : null;

  let sent = 0;
  let failed = 0;
  let sentToday = await countSentToday(msg.userId);

  for (const jid of msg.targetJids) {
    // Anti-ban: enforce daily limit per session.
    if (sentToday >= env.dailyLimit) {
      await markLog(msg.id, jid, "FAILED", "تم تجاوز الحد اليومي للإرسال");
      failed++;
      continue;
    }

    try {
      const res = await gateway.send(msg.userId, {
        jid,
        body: msg.body,
        media,
      });
      if (res.ok) {
        await markLog(msg.id, jid, "SENT");
        sent++;
        sentToday++;
      } else {
        await markLog(msg.id, jid, "FAILED", res.error ?? "فشل غير معروف");
        failed++;
      }
    } catch (err) {
      await markLog(msg.id, jid, "FAILED", (err as Error).message);
      failed++;
    }

    // Anti-ban: randomized human-like delay between recipients.
    if (msg.targetJids.length > 1) {
      await sleep(randomDelay(env.minDelay, env.maxDelay));
    }
  }

  const status =
    failed === 0 ? "SENT" : sent === 0 ? "FAILED" : "PARTIAL";
  await prisma.scheduledMessage.update({
    where: { id: msg.id },
    data: { status },
  });
  console.log(`[worker] ${msg.id} done: sent=${sent} failed=${failed} -> ${status}`);
}

async function markLog(
  scheduledMessageId: string,
  targetJid: string,
  status: "SENT" | "FAILED",
  error?: string,
) {
  await prisma.messageLog.updateMany({
    where: { scheduledMessageId, targetJid },
    data: { status, error: error ?? null, sentAt: status === "SENT" ? new Date() : null },
  });
}

const worker = new Worker<SendJobData>(
  SEND_QUEUE,
  async (job) => processSend(job.data),
  { connection: connection as never, concurrency: 5 },
);

worker.on("failed", (job, err) => {
  console.error(`[worker] job ${job?.id} failed:`, err.message);
});

console.log("[worker] scheduler started, waiting for jobs...");
