// Shared DTOs and domain types used across api / gateway / worker / web.

export type WaSessionStatus =
  | "PENDING_QR"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "LOGGED_OUT"
  | "BANNED";

export interface SessionState {
  status: WaSessionStatus;
  phoneNumber?: string | null;
  qr?: string | null; // QR string (to render as QR code) when PENDING_QR
  pairingCode?: string | null; // 8-char code for "link with phone number"
}

export interface WaContact {
  jid: string;
  name?: string | null;
  phone?: string | null;
  isMe?: boolean;
}

export interface WaGroupInfo {
  jid: string;
  subject?: string | null;
  participantsCount: number;
}

export type MediaKind = "IMAGE" | "VIDEO" | "DOCUMENT";

export interface OutgoingMedia {
  /** Absolute path on the server the gateway can read. */
  path: string;
  kind: MediaKind;
  mimeType: string;
  fileName?: string;
}

export interface SendResult {
  jid: string;
  ok: boolean;
  error?: string;
}

// The send job payload handed from the worker to the gateway.
export interface SendRequest {
  userId: string;
  body?: string | null;
  media?: OutgoingMedia | null;
  targets: string[]; // resolved WhatsApp JIDs
}

// ===== BullMQ scheduling =====
export const SEND_QUEUE = "waasw-send";

// Job payload stored in BullMQ for a scheduled message.
export interface SendJobData {
  scheduledMessageId: string;
  userId: string;
}
