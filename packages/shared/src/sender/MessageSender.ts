import type {
  WaContact,
  WaGroupInfo,
  OutgoingMedia,
  SessionState,
} from "../types.js";

/**
 * Abstraction over a WhatsApp transport.
 *
 * The first implementation is BaileysSender (unofficial linked-device).
 * A future CloudApiSender (official Meta WhatsApp Cloud API) can implement
 * the same interface so the rest of the system never changes.
 */
export interface MessageSender {
  /** Ensure a session exists for the user and return its current state. */
  getState(userId: string): Promise<SessionState>;

  /** Start (or restart) the linking flow; emits QR via the gateway's WS. */
  connect(userId: string): Promise<SessionState>;

  /** Tear down the socket without deleting credentials. */
  disconnect(userId: string): Promise<void>;

  /** Delete credentials and unlink the device. */
  logout(userId: string): Promise<void>;

  listContacts(userId: string): Promise<WaContact[]>;

  listGroups(userId: string): Promise<WaGroupInfo[]>;

  sendText(userId: string, jid: string, body: string): Promise<void>;

  sendMedia(
    userId: string,
    jid: string,
    media: OutgoingMedia,
    caption?: string,
  ): Promise<void>;
}
