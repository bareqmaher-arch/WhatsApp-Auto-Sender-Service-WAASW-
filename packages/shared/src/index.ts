export * from "./types.js";
export * from "./sender/MessageSender.js";
export * from "./gatewayClient.js";

/** Return a random integer delay in [min, max] for anti-ban pacing. */
export function randomDelay(minMs: number, maxMs: number): number {
  if (maxMs <= minMs) return minMs;
  return Math.floor(minMs + Math.random() * (maxMs - minMs));
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Normalize a phone number / id into a WhatsApp user JID. */
export function toUserJid(input: string): string {
  if (input.includes("@")) return input;
  const digits = input.replace(/[^0-9]/g, "");
  return `${digits}@s.whatsapp.net`;
}
