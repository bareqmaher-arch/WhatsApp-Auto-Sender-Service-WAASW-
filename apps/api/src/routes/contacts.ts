import type { FastifyInstance } from "fastify";
import { prisma } from "@waasw/db";

export async function registerContacts(app: FastifyInstance) {
  const guard = { preHandler: [app.authenticate] };

  app.get<{ Querystring: { q?: string } }>("/contacts", guard, async (req) => {
    const q = req.query.q?.trim();
    return prisma.contact.findMany({
      where: {
        userId: req.userId,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: { name: "asc" },
      take: 1000,
    });
  });

  app.get<{ Querystring: { q?: string } }>("/groups", guard, async (req) => {
    const q = req.query.q?.trim();
    return prisma.waGroup.findMany({
      where: {
        userId: req.userId,
        ...(q ? { subject: { contains: q, mode: "insensitive" } } : {}),
      },
      orderBy: { subject: "asc" },
      take: 1000,
    });
  });
}
