import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  Browsers,
  jidNormalizedUser,
  getContentType,
  type WASocket,
  type ConnectionState,
  type proto,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import { prisma, WaSessionStatus, MsgContentType } from "@waasw/db";
import { sleep } from "@waasw/shared";
import type {
  SessionState,
  WaContact,
  WaGroupInfo,
  OutgoingMedia,
} from "@waasw/shared";

const logger = pino({ level: process.env.WA_LOG_LEVEL ?? "warn" });

const AUTH_ROOT = process.env.WA_AUTH_DIR ?? "./wa-auth";

interface Session {
  userId: string;
  sock?: WASocket;
  status: SessionState["status"];
  qr?: string | null;
  pairingCode?: string | null;
  phoneNumber?: string | null;
  contacts: Map<string, WaContact>;
  // guards against concurrent connect() calls
  starting?: boolean;
  // phone-number pairing flow
  pairPhone?: string;
  pairRequested?: boolean;
  pairError?: string;
  pairInFlight?: boolean;
}

function authDir(userId: string) {
  return join(AUTH_ROOT, userId);
}

export class SessionManager {
  private sessions = new Map<string, Session>();

  private get(userId: string): Session {
    let s = this.sessions.get(userId);
    if (!s) {
      s = { userId, status: "DISCONNECTED", contacts: new Map() };
      this.sessions.set(userId, s);
    }
    return s;
  }

  getState(userId: string): SessionState {
    const s = this.get(userId);
    return {
      status: s.status,
      qr: s.qr ?? null,
      pairingCode: s.pairingCode ?? null,
      phoneNumber: s.phoneNumber ?? null,
    };
  }

  /**
   * Link via phone-number pairing code (for when the QR can't be scanned —
   * e.g. the dashboard is open on the same phone as WhatsApp).
   * Returns an 8-char code the user types into WhatsApp:
   * Linked devices → Link a device → Link with phone number instead.
   */
  async startPairing(userId: string, phoneRaw: string): Promise<string> {
    const phone = (phoneRaw || "").replace(/[^0-9]/g, "");
    if (phone.length < 8) throw new Error("رقم هاتف غير صالح (بصيغة دولية بدون +)");

    const s = this.get(userId);
    // Prevent overlapping requests only (a single tap still gets a fresh code).
    if (s.pairInFlight) throw new Error("جارٍ توليد الرمز، انتظر لحظة…");
    s.pairInFlight = true;
    try {
      // Always start a fresh, unregistered session so a NEW code is generated.
      await this.logout(userId);
      s.pairPhone = phone;
      s.pairRequested = false;
      s.pairingCode = null;
      s.pairError = undefined;
      await this.connect(userId);

      // Wait for the handler to obtain the code (socket becomes ready ~1-3s).
      for (let i = 0; i < 40; i++) {
        if (s.pairingCode) return s.pairingCode;
        if (s.pairError) throw new Error(s.pairError);
        await sleep(500);
      }
      throw new Error("انتهت المهلة دون توليد رمز. حاول مرة أخرى بعد قليل.");
    } finally {
      s.pairInFlight = false;
    }
  }

  /** Request a pairing code on the live socket (called when it's ready). */
  private async tryRequestPairingCode(userId: string) {
    const s = this.get(userId);
    if (!s.pairPhone || s.pairRequested || !s.sock) return;
    if (s.sock.authState.creds.registered) return;
    s.pairRequested = true;
    try {
      const code = await s.sock.requestPairingCode(s.pairPhone);
      s.pairingCode = code;
      s.status = "PENDING_QR";
      logger.info({ userId }, "pairing code generated");
    } catch (err) {
      s.pairError = (err as Error).message || "تعذّر توليد الرمز";
      logger.error({ err }, "requestPairingCode failed");
    }
  }

  private async persistStatus(userId: string, status: WaSessionStatus, phone?: string | null) {
    await prisma.waSession
      .upsert({
        where: { userId },
        create: {
          userId,
          status,
          phoneNumber: phone ?? undefined,
          authStateRef: authDir(userId),
          lastSeenAt: new Date(),
        },
        update: {
          status,
          phoneNumber: phone ?? undefined,
          lastSeenAt: new Date(),
        },
      })
      .catch((e) => logger.error({ e }, "persistStatus failed"));
  }

  /** Start (or restart) a socket for the user. Idempotent-ish. */
  async connect(userId: string): Promise<SessionState> {
    const s = this.get(userId);
    if (s.sock && (s.status === "CONNECTED" || s.status === "CONNECTING")) {
      return this.getState(userId);
    }
    if (s.starting) return this.getState(userId);
    s.starting = true;

    try {
      await mkdir(authDir(userId), { recursive: true });
      const { state, saveCreds } = await useMultiFileAuthState(authDir(userId));
      const { version } = await fetchLatestBaileysVersion();

      const sock = makeWASocket({
        version,
        auth: state,
        logger,
        // Pairing code links best with a desktop browser signature.
        browser: Browsers.ubuntu("Chrome"),
        printQRInTerminal: false,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        // Keep the socket open ~5 min so a pairing code stays valid long
        // enough for the user to type it (instead of cycling every ~60s).
        qrTimeout: 300_000,
      });

      s.sock = sock;
      s.status = "CONNECTING";
      await this.persistStatus(userId, "CONNECTING");

      sock.ev.on("creds.update", saveCreds);

      sock.ev.on("connection.update", (update) =>
        this.onConnectionUpdate(userId, update),
      );

      // Collect contacts as they stream in.
      sock.ev.on("contacts.upsert", (contacts) => {
        for (const c of contacts) this.upsertContact(userId, c);
      });
      sock.ev.on("contacts.update", (contacts) => {
        for (const c of contacts) this.upsertContact(userId, c);
      });
      sock.ev.on("messaging-history.set", ({ contacts, messages }) => {
        for (const c of contacts) this.upsertContact(userId, c);
        for (const m of messages) this.persistMessage(userId, m);
      });

      // Live incoming + outgoing messages (read-only capture).
      sock.ev.on("messages.upsert", ({ messages }) => {
        for (const m of messages) this.persistMessage(userId, m);
      });

      // Fallback: request the pairing code shortly after the socket starts,
      // in case the `qr` event is slow/absent (the qr handler also calls this,
      // guarded by pairRequested so it only runs once).
      if (s.pairPhone) {
        setTimeout(() => this.tryRequestPairingCode(userId).catch(() => {}), 3500);
      }
    } catch (err) {
      logger.error({ err }, "connect failed");
      s.status = "DISCONNECTED";
    } finally {
      s.starting = false;
    }

    return this.getState(userId);
  }

  private upsertContact(userId: string, c: { id?: string; name?: string; notify?: string; verifiedName?: string }) {
    if (!c.id || !c.id.endsWith("@s.whatsapp.net")) return;
    const jid = jidNormalizedUser(c.id);
    const s = this.get(userId);
    const existing = s.contacts.get(jid);
    const name = c.name || c.notify || c.verifiedName || existing?.name || null;
    s.contacts.set(jid, {
      jid,
      name,
      phone: jid.split("@")[0],
    });
  }

  /** Map a Baileys message proto into our DB row and persist it (deduped). */
  private async persistMessage(userId: string, m: proto.IWebMessageInfo) {
    try {
      const id = m.key?.id;
      const chatJid = m.key?.remoteJid;
      if (!id || !chatJid) return;
      // Ignore status broadcast and protocol/empty messages.
      if (chatJid === "status@broadcast") return;
      const content = m.message;
      if (!content) return;

      const ct = getContentType(content);
      const map: Record<string, MsgContentType> = {
        conversation: "TEXT",
        extendedTextMessage: "TEXT",
        imageMessage: "IMAGE",
        videoMessage: "VIDEO",
        audioMessage: "AUDIO",
        documentMessage: "DOCUMENT",
        documentWithCaptionMessage: "DOCUMENT",
        stickerMessage: "STICKER",
      };
      const type = (ct && map[ct]) || "OTHER";
      // Skip pure protocol/reaction/ephemeral wrappers we don't display.
      if (!ct || ct === "protocolMessage" || ct === "senderKeyDistributionMessage") {
        return;
      }

      const body =
        content.conversation ??
        content.extendedTextMessage?.text ??
        content.imageMessage?.caption ??
        content.videoMessage?.caption ??
        content.documentMessage?.caption ??
        content.documentWithCaptionMessage?.message?.documentMessage?.caption ??
        null;

      const tsRaw = m.messageTimestamp;
      const tsNum =
        typeof tsRaw === "number"
          ? tsRaw
          : tsRaw
            ? Number(tsRaw.toString())
            : Math.floor(Date.now() / 1000);
      const timestamp = new Date(tsNum * 1000);

      await prisma.waMessage.upsert({
        where: { userId_waMessageId: { userId, waMessageId: id } },
        create: {
          userId,
          chatJid,
          waMessageId: id,
          fromMe: !!m.key?.fromMe,
          senderJid: m.key?.participant ?? null,
          type,
          body,
          timestamp,
        },
        update: { body, type },
      });
    } catch (err) {
      logger.error({ err }, "persistMessage failed");
    }
  }

  private async onConnectionUpdate(
    userId: string,
    update: Partial<ConnectionState>,
  ) {
    const s = this.get(userId);
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      s.qr = qr;
      s.status = "PENDING_QR";
      await this.persistStatus(userId, "PENDING_QR");
      // Socket is now ready — if a phone-pairing was requested, get the code.
      if (s.pairPhone) await this.tryRequestPairingCode(userId);
    }

    if (connection === "open") {
      s.qr = null;
      s.pairingCode = null;
      s.pairPhone = undefined;
      s.pairRequested = false;
      s.pairError = undefined;
      s.status = "CONNECTED";
      s.phoneNumber = s.sock?.user?.id ? jidNormalizedUser(s.sock.user.id).split("@")[0] : null;
      // add self
      if (s.sock?.user?.id) {
        const meJid = jidNormalizedUser(s.sock.user.id);
        s.contacts.set(meJid, { jid: meJid, name: s.sock.user.name ?? "أنا", phone: meJid.split("@")[0], isMe: true });
      }
      await this.persistStatus(userId, "CONNECTED", s.phoneNumber);
      logger.info({ userId }, "WhatsApp connected");
    }

    if (connection === "close") {
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      const banned = statusCode === DisconnectReason.forbidden || statusCode === 403;

      s.sock = undefined;

      if (banned) {
        s.status = "BANNED";
        await this.persistStatus(userId, "BANNED");
        logger.warn({ userId }, "session appears BANNED");
        return;
      }

      if (loggedOut) {
        s.status = "LOGGED_OUT";
        await this.persistStatus(userId, "LOGGED_OUT");
        await rm(authDir(userId), { recursive: true, force: true }).catch(() => {});
        logger.warn({ userId }, "logged out, creds cleared");
        return;
      }

      // transient: auto-reconnect. If a pairing is still in progress, let the
      // reconnected socket request a fresh code (the old one is now invalid).
      if (s.pairPhone) s.pairRequested = false;
      s.status = "DISCONNECTED";
      await this.persistStatus(userId, "DISCONNECTED");
      logger.info({ userId, statusCode }, "connection closed, reconnecting...");
      setTimeout(() => this.connect(userId).catch(() => {}), 2500);
    }
  }

  async disconnect(userId: string): Promise<void> {
    const s = this.get(userId);
    try {
      await s.sock?.ws.close();
    } catch {
      /* ignore */
    }
    s.sock = undefined;
    s.status = "DISCONNECTED";
    await this.persistStatus(userId, "DISCONNECTED");
  }

  async logout(userId: string): Promise<void> {
    const s = this.get(userId);
    try {
      await s.sock?.logout();
    } catch {
      /* ignore */
    }
    s.sock = undefined;
    s.status = "LOGGED_OUT";
    s.contacts.clear();
    s.qr = null;
    s.pairingCode = null;
    s.pairPhone = undefined;
    s.pairRequested = false;
    s.pairError = undefined;
    await rm(authDir(userId), { recursive: true, force: true }).catch(() => {});
    await this.persistStatus(userId, "LOGGED_OUT");
  }

  private requireSock(userId: string): WASocket {
    const s = this.get(userId);
    if (!s.sock || s.status !== "CONNECTED") {
      throw new Error("WhatsApp session is not connected");
    }
    return s.sock;
  }

  listContacts(userId: string): WaContact[] {
    return [...this.get(userId).contacts.values()].sort((a, b) =>
      (a.name ?? a.jid).localeCompare(b.name ?? b.jid),
    );
  }

  async listGroups(userId: string): Promise<WaGroupInfo[]> {
    const sock = this.requireSock(userId);
    const all = await sock.groupFetchAllParticipating();
    return Object.values(all).map((g) => ({
      jid: g.id,
      subject: g.subject ?? null,
      participantsCount: g.participants?.length ?? 0,
    }));
  }

  async sendText(userId: string, jid: string, body: string): Promise<void> {
    const sock = this.requireSock(userId);
    await sock.sendMessage(jid, { text: body });
  }

  async sendMedia(
    userId: string,
    jid: string,
    media: OutgoingMedia,
    caption?: string,
  ): Promise<void> {
    const sock = this.requireSock(userId);
    if (media.kind === "IMAGE") {
      await sock.sendMessage(jid, { image: { url: media.path }, caption });
    } else if (media.kind === "VIDEO") {
      await sock.sendMessage(jid, { video: { url: media.path }, caption });
    } else {
      await sock.sendMessage(jid, {
        document: { url: media.path },
        mimetype: media.mimeType,
        fileName: media.fileName ?? "file",
        caption,
      });
    }
  }

  /** Restore sessions that were CONNECTED before a restart. */
  async restoreAll(): Promise<void> {
    const sessions = await prisma.waSession.findMany({
      where: { status: { in: ["CONNECTED", "CONNECTING", "PENDING_QR", "DISCONNECTED"] } },
    });
    for (const row of sessions) {
      logger.info({ userId: row.userId }, "restoring session");
      this.connect(row.userId).catch((e) =>
        logger.error({ e, userId: row.userId }, "restore failed"),
      );
    }
  }
}

export const sessionManager = new SessionManager();
