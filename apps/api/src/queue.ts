import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { SEND_QUEUE, type SendJobData } from "@waasw/shared";
import { env } from "./env.js";

export const connection = new Redis(env.redisUrl, {
  maxRetriesPerRequest: null,
});

// bullmq bundles its own ioredis copy; the instance is runtime-compatible
// but TS sees two distinct types, so we cast the connection.
export const sendQueue = new Queue<SendJobData>(SEND_QUEUE, {
  connection: connection as never,
});

/** Schedule a message to fire at `sendAt`. Returns the BullMQ job id. */
export async function scheduleSendJob(
  data: SendJobData,
  sendAt: Date,
): Promise<string> {
  const delay = Math.max(0, sendAt.getTime() - Date.now());
  const job = await sendQueue.add("send", data, {
    delay,
    jobId: data.scheduledMessageId,
    removeOnComplete: true,
    removeOnFail: 100,
    attempts: 1,
  });
  return job.id!;
}

export async function cancelSendJob(jobId: string): Promise<void> {
  const job = await sendQueue.getJob(jobId);
  if (job) await job.remove().catch(() => {});
}
