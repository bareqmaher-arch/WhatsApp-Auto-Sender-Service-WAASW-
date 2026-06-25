import type { FastifyInstance } from "fastify";
import { prisma } from "@waasw/db";

export async function registerChats(app: FastifyInstance) {
  const guard = { preHandler: [app.authenticate] };

  // Conversation list: one entry per chat with its latest message + count.
  app.get("/chats", guard, async (req) => {
    const userId = req.userId;
    const grouped = await prisma.waMessage.groupBy({
      by: ["chatJid"],
      where: { userId },
      _max: { timestamp: true },
      _count: { _all: true },
      orderBy: { _max: { timestamp: "desc" } },
      take: 200,
    });

    const chats = await Promise.all(
      grouped.map(async (g) => {
        const last = await prisma.waMessage.findFirst({
          where: { userId, chatJid: g.chatJid },
          orderBy: { timestamp: "desc" },
          select: { body: true, type: true, fromMe: true, timestamp: true },
        });
        return {
          chatJid: g.chatJid,
          count: g._count._all,
          lastAt: g._max.timestamp,
          lastBody: last?.body ?? null,
          lastType: last?.type ?? "TEXT",
          lastFromMe: last?.fromMe ?? false,
        };
      }),
    );

    return chats;
  });

  // Messages for one chat, newest-first, with a `before` timestamp cursor.
  app.get<{
    Params: { jid: string };
    Querystring: { before?: string; limit?: string };
  }>("/chats/:jid/messages", guard, async (req) => {
    const userId = req.userId;
    const jid = decodeURIComponent(req.params.jid);
    const limit = Math.min(Number(req.query.limit ?? 50), 100);
    const before = req.query.before ? new Date(req.query.before) : undefined;

    return prisma.waMessage.findMany({
      where: {
        userId,
        chatJid: jid,
        ...(before ? { timestamp: { lt: before } } : {}),
      },
      orderBy: { timestamp: "desc" },
      take: limit,
      select: {
        id: true,
        body: true,
        type: true,
        fromMe: true,
        senderJid: true,
        timestamp: true,
      },
    });
  });
}
