import "./loadenv.js";
import Fastify from "fastify";
import { sessionManager } from "./baileys/SessionManager.js";
import type { OutgoingMedia } from "@waasw/shared";

const PORT = Number(process.env.GATEWAY_PORT ?? 4001);
const INTERNAL_TOKEN = process.env.INTERNAL_TOKEN ?? "change-me-internal-token";

const app = Fastify({ logger: false });

// Only the API (and worker) may call the gateway.
app.addHook("onRequest", async (req, reply) => {
  if (req.url === "/health") return;
  if (req.headers["x-internal-token"] !== INTERNAL_TOKEN) {
    reply.code(401).send({ error: "unauthorized" });
  }
});

app.get("/health", async () => ({ ok: true }));

app.get<{ Params: { userId: string } }>(
  "/sessions/:userId/state",
  async (req) => sessionManager.getState(req.params.userId),
);

app.post<{ Params: { userId: string } }>(
  "/sessions/:userId/connect",
  async (req) => sessionManager.connect(req.params.userId),
);

app.post<{ Params: { userId: string } }>(
  "/sessions/:userId/disconnect",
  async (req) => {
    await sessionManager.disconnect(req.params.userId);
    return { ok: true };
  },
);

app.post<{ Params: { userId: string } }>(
  "/sessions/:userId/logout",
  async (req) => {
    await sessionManager.logout(req.params.userId);
    return { ok: true };
  },
);

app.post<{ Params: { userId: string }; Body: { phoneNumber: string } }>(
  "/sessions/:userId/pair",
  async (req, reply) => {
    try {
      const code = await sessionManager.startPairing(req.params.userId, req.body?.phoneNumber);
      return { code };
    } catch (err) {
      return reply.code(400).send({ error: (err as Error).message });
    }
  },
);

app.get<{ Params: { userId: string } }>(
  "/sessions/:userId/contacts",
  async (req) => sessionManager.listContacts(req.params.userId),
);

app.get<{ Params: { userId: string } }>(
  "/sessions/:userId/groups",
  async (req) => sessionManager.listGroups(req.params.userId),
);

interface SendBody {
  jid: string;
  body?: string | null;
  media?: OutgoingMedia | null;
}

app.post<{ Params: { userId: string }; Body: SendBody }>(
  "/sessions/:userId/send",
  async (req, reply) => {
    const { userId } = req.params;
    const { jid, body, media } = req.body;
    try {
      if (media) {
        await sessionManager.sendMedia(userId, jid, media, body ?? undefined);
      } else if (body) {
        await sessionManager.sendText(userId, jid, body);
      } else {
        return reply.code(400).send({ ok: false, error: "empty message" });
      }
      return { ok: true };
    } catch (err) {
      return reply
        .code(500)
        .send({ ok: false, error: (err as Error).message });
    }
  },
);

async function main() {
  await app.listen({ port: PORT, host: "0.0.0.0" });
  // eslint-disable-next-line no-console
  console.log(`[wa-gateway] listening on :${PORT}`);
  // Restore previously linked sessions on boot.
  await sessionManager.restoreAll();
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
