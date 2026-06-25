import "./loadenv.js";
import { join, resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { env } from "./env.js";
import { registerAuth } from "./routes/auth.js";
import { registerSessions } from "./routes/sessions.js";
import { registerContacts } from "./routes/contacts.js";
import { registerAudiences } from "./routes/audiences.js";
import { registerMessages } from "./routes/messages.js";
import { registerMedia } from "./routes/media.js";
import { registerChats } from "./routes/chats.js";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string };
    user: { sub: string };
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (req: any, reply: any) => Promise<void>;
  }
  interface FastifyRequest {
    userId: string;
  }
}

async function main() {
  const uploadDir = resolve(env.uploadDir);
  await mkdir(uploadDir, { recursive: true });

  const app = Fastify({ logger: { level: "info" } });

  await app.register(cors, { origin: env.webOrigin, credentials: true });
  await app.register(jwt, { secret: env.jwtSecret });
  await app.register(multipart, { limits: { fileSize: 64 * 1024 * 1024 } });
  await app.register(fastifyStatic, {
    root: uploadDir,
    prefix: "/uploads/",
  });

  // Auth guard: verifies JWT and sets req.userId
  app.decorate("authenticate", async (req: any, reply: any) => {
    try {
      await req.jwtVerify();
      req.userId = req.user.sub;
    } catch {
      reply.code(401).send({ error: "unauthorized" });
    }
  });

  app.get("/health", async () => ({ ok: true }));

  await registerAuth(app);
  await registerSessions(app);
  await registerContacts(app);
  await registerAudiences(app);
  await registerMedia(app, uploadDir);
  await registerMessages(app);
  await registerChats(app);

  await app.listen({ port: env.port, host: "0.0.0.0" });
  app.log.info(`[api] listening on :${env.port}`);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
