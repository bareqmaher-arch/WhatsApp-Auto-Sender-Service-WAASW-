export const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "مجدولة",
  SENDING: "يُرسل",
  SENT: "مُرسلة",
  PARTIAL: "جزئية",
  FAILED: "فشل",
  CANCELLED: "ملغاة",
};

export const STATUS_TONE: Record<string, "lime" | "green" | "blue" | "gray" | "red"> = {
  SCHEDULED: "blue",
  SENDING: "blue",
  SENT: "green",
  PARTIAL: "gray",
  FAILED: "red",
  CANCELLED: "gray",
};

export const MEDIA_LABEL: Record<string, string> = {
  IMAGE: "📷 صورة",
  VIDEO: "🎥 فيديو",
  AUDIO: "🎙️ صوت",
  DOCUMENT: "📄 ملف",
  STICKER: "🌟 ملصق",
  OTHER: "✉️ رسالة",
};

export function jidDigits(jid: string) {
  return "+" + jid.split("@")[0];
}

export function fmtDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("ar", { day: "2-digit", month: "short" });
}

export function fmtTime(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" });
}

export function fmtRemaining(targetMs: number, nowMs: number): string {
  const ms = targetMs - nowMs;
  if (ms <= 0) return "الآن";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d}ي`);
  if (h) parts.push(`${h}س`);
  if (m) parts.push(`${m}د`);
  if (!d && !h) parts.push(`${sec}ث`);
  return parts.slice(0, 2).join(" ");
}
