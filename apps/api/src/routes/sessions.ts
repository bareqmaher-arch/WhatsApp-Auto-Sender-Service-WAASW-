import type { FastifyInstance } from "fastify";
import { prisma } from "@waasw/db";
import { gateway } from "../gateway.js";

export async function registerSessions(app: FastifyInstance) {
  const guard = { preHandler: [app.authenticate] };

  // Current linking state (status + QR). The web polls this while linking.
  app.get("/sessions/me", guard, async (req) => {
    return gateway.state(req.userId);
  });

  app.post("/sessions/connect", guard, async (req) => {
    return gateway.connect(req.userId);
  });

  // Link via phone-number pairing code (same-device friendly).
  app.post<{ Body: { phoneNumber: string } }>("/sessions/pair", guard, async (req, reply) => {
    try {
      return await gateway.pair(req.userId, req.body?.phoneNumber);
    } catch (e) {
      return reply.code(400).send({ error: (e as Error).message });
    }
  });

  app.post("/sessions/disconnect", guard, async (req) => {
    return gateway.disconnect(req.userId);
  });

  app.post("/sessions/logout", guard, async (req) => {
    await gateway.logout(req.userId);
    await prisma.contact.deleteMany({ where: { userId: req.userId } });
    await prisma.waGroup.deleteMany({ where: { userId: req.userId } });
    return { ok: true };
  });

  // Pull contacts + groups from the live session and cache them in the DB.
  app.post("/sessions/sync", guard, async (req) => {
    const userId = req.userId;
    const [contacts, groups] = await Promise.all([
      gateway.contacts(userId),
      gateway.groups(userId),
    ]);

    await prisma.$transaction([
      ...contacts.map((c) =>
        prisma.contact.upsert({
          where: { userId_waJid: { userId, waJid: c.jid } },
          create: {
            userId,
            waJid: c.jid,
            name: c.name ?? null,
            phone: c.phone ?? null,
            isMe: c.isMe ?? false,
          },
          update: { name: c.name ?? null, phone: c.phone ?? null },
        }),
      ),
      ...groups.map((g) =>
        prisma.waGroup.upsert({
          where: { userId_waJid: { userId, waJid: g.jid } },
          create: {
            userId,
            waJid: g.jid,
            subject: g.subject ?? null,
            participantsCount: g.participantsCount,
          },
          update: {
            subject: g.subject ?? null,
            participantsCount: g.participantsCount,
          },
        }),
      ),
    ]);

    return { contacts: contacts.length, groups: groups.length };
  });
}
