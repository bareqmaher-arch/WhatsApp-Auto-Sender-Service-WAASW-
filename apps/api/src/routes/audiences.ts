import type { FastifyInstance } from "fastify";
import { prisma } from "@waasw/db";

interface AudienceBody {
  name: string;
  contactIds?: string[];
  groupIds?: string[];
}

export async function registerAudiences(app: FastifyInstance) {
  const guard = { preHandler: [app.authenticate] };

  app.get("/audiences", guard, async (req) => {
    return prisma.audience.findMany({
      where: { userId: req.userId },
      include: {
        members: { include: { contact: true, group: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  });

  app.post<{ Body: AudienceBody }>("/audiences", guard, async (req, reply) => {
    const { name, contactIds = [], groupIds = [] } = req.body ?? ({} as AudienceBody);
    if (!name?.trim()) return reply.code(400).send({ error: "الاسم مطلوب" });

    const audience = await prisma.audience.create({
      data: {
        userId: req.userId,
        name: name.trim(),
        members: {
          create: [
            ...contactIds.map((id) => ({ type: "CONTACT" as const, contactId: id })),
            ...groupIds.map((id) => ({ type: "GROUP" as const, groupId: id })),
          ],
        },
      },
      include: { members: true },
    });
    return audience;
  });

  app.delete<{ Params: { id: string } }>("/audiences/:id", guard, async (req) => {
    await prisma.audience.deleteMany({
      where: { id: req.params.id, userId: req.userId },
    });
    return { ok: true };
  });
}
