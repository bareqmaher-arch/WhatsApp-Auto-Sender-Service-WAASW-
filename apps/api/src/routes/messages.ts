import type { FastifyInstance } from "fastify";
import { prisma } from "@waasw/db";
import { resolveTargetJids, type TargetSelection } from "../targets.js";
import { scheduleSendJob, cancelSendJob } from "../queue.js";

interface ComposeBody extends TargetSelection {
  body?: string;
  mediaAssetId?: string;
  // ISO datetime; if omitted -> send now
  sendAt?: string;
  // explicit resolved JIDs (used when editing to keep the same recipients)
  targetJids?: string[];
}

async function buildTargets(userId: string, body: ComposeBody) {
  // Prefer explicit JIDs (edit flow) over a fresh selection resolve.
  const jids = body.targetJids?.length
    ? body.targetJids
    : await resolveTargetJids(userId, body);
  if (jids.length === 0) throw new Error("لم يتم اختيار أي مستلم");
  if (!body.body?.trim() && !body.mediaAssetId) {
    throw new Error("الرسالة فارغة: أضف نصاً أو وسائط");
  }
  return jids;
}

export async function registerMessages(app: FastifyInstance) {
  const guard = { preHandler: [app.authenticate] };

  // Create a scheduled message (also used for "send now" with sendAt=now).
  app.post<{ Body: ComposeBody }>("/messages", guard, async (req, reply) => {
    const userId = req.userId;
    let targetJids: string[];
    try {
      targetJids = await buildTargets(userId, req.body);
    } catch (e) {
      return reply.code(400).send({ error: (e as Error).message });
    }

    const sendAt = req.body.sendAt ? new Date(req.body.sendAt) : new Date();

    const msg = await prisma.scheduledMessage.create({
      data: {
        userId,
        body: req.body.body?.trim() || null,
        mediaAssetId: req.body.mediaAssetId || null,
        sendAt,
        targetJids,
        status: "SCHEDULED",
        logs: {
          create: targetJids.map((jid) => ({ targetJid: jid, status: "PENDING" })),
        },
      },
    });

    const jobId = await scheduleSendJob({ scheduledMessageId: msg.id, userId }, sendAt);
    await prisma.scheduledMessage.update({ where: { id: msg.id }, data: { jobId } });

    return { id: msg.id, sendAt, targets: targetJids.length };
  });

  // List scheduled / sent messages with per-recipient logs.
  app.get("/messages", guard, async (req) => {
    return prisma.scheduledMessage.findMany({
      where: { userId: req.userId },
      include: {
        mediaAsset: { select: { type: true, fileName: true } },
        logs: true,
      },
      orderBy: { sendAt: "desc" },
      take: 200,
    });
  });

  // Cancel a scheduled (not yet sent) message.
  app.delete<{ Params: { id: string } }>("/messages/:id", guard, async (req, reply) => {
    const msg = await prisma.scheduledMessage.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!msg) return reply.code(404).send({ error: "غير موجود" });
    if (msg.status !== "SCHEDULED") {
      return reply.code(409).send({ error: "لا يمكن إلغاء رسالة قيد الإرسال أو مُرسلة" });
    }
    if (msg.jobId) await cancelSendJob(msg.jobId);
    await prisma.scheduledMessage.update({
      where: { id: msg.id },
      data: { status: "CANCELLED" },
    });
    return { ok: true };
  });

  // Edit a still-scheduled message (body, media, recipients, time) and reschedule.
  app.put<{ Params: { id: string }; Body: ComposeBody }>(
    "/messages/:id",
    guard,
    async (req, reply) => {
      const userId = req.userId;
      const msg = await prisma.scheduledMessage.findFirst({
        where: { id: req.params.id, userId },
      });
      if (!msg) return reply.code(404).send({ error: "غير موجود" });
      if (msg.status !== "SCHEDULED") {
        return reply.code(409).send({ error: "لا يمكن تعديل رسالة قيد الإرسال أو مُرسلة" });
      }

      let targetJids: string[];
      try {
        targetJids = await buildTargets(userId, req.body);
      } catch (e) {
        return reply.code(400).send({ error: (e as Error).message });
      }

      const sendAt = req.body.sendAt ? new Date(req.body.sendAt) : new Date();

      // Cancel the old job and rebuild logs + reschedule.
      if (msg.jobId) await cancelSendJob(msg.jobId);
      await prisma.messageLog.deleteMany({ where: { scheduledMessageId: msg.id } });

      await prisma.scheduledMessage.update({
        where: { id: msg.id },
        data: {
          body: req.body.body?.trim() || null,
          mediaAssetId: req.body.mediaAssetId || null,
          sendAt,
          targetJids,
          status: "SCHEDULED",
          logs: {
            create: targetJids.map((jid) => ({ targetJid: jid, status: "PENDING" })),
          },
        },
      });

      const jobId = await scheduleSendJob({ scheduledMessageId: msg.id, userId }, sendAt);
      await prisma.scheduledMessage.update({ where: { id: msg.id }, data: { jobId } });

      return { id: msg.id, sendAt, targets: targetJids.length };
    },
  );

  // Clear the entire log: cancel pending jobs, then delete all messages.
  app.delete("/messages", guard, async (req) => {
    const pending = await prisma.scheduledMessage.findMany({
      where: { userId: req.userId, status: "SCHEDULED", jobId: { not: null } },
      select: { jobId: true },
    });
    await Promise.all(pending.map((p) => (p.jobId ? cancelSendJob(p.jobId) : null)));
    const { count } = await prisma.scheduledMessage.deleteMany({
      where: { userId: req.userId },
    });
    return { ok: true, deleted: count };
  });
}
