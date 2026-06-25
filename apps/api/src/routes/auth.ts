import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "@waasw/db";

interface Credentials {
  email: string;
  password: string;
  name?: string;
}

export async function registerAuth(app: FastifyInstance) {
  app.post<{ Body: Credentials }>("/auth/register", async (req, reply) => {
    const { email, password, name } = req.body ?? ({} as Credentials);
    if (!email || !password || password.length < 6) {
      return reply.code(400).send({ error: "بريد وكلمة مرور (6 أحرف فأكثر) مطلوبة" });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return reply.code(409).send({ error: "البريد مستخدم مسبقاً" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, name: name ?? null },
    });
    const token = app.jwt.sign({ sub: user.id });
    return { token, user: { id: user.id, email: user.email, name: user.name } };
  });

  app.post<{ Body: Credentials }>("/auth/login", async (req, reply) => {
    const { email, password } = req.body ?? ({} as Credentials);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return reply.code(401).send({ error: "بيانات الدخول غير صحيحة" });
    }
    const token = app.jwt.sign({ sub: user.id });
    return { token, user: { id: user.id, email: user.email, name: user.name } };
  });

  app.get(
    "/auth/me",
    { preHandler: [app.authenticate] },
    async (req) => {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          email: true,
          name: true,
          timezone: true,
          session: { select: { phoneNumber: true, status: true } },
        },
      });
      return { user };
    },
  );
}
