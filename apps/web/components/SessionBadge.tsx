"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";

const cls: Record<string, string> = {
  CONNECTED: "pill-green",
  PENDING_QR: "pill-blue",
  CONNECTING: "pill-blue",
  DISCONNECTED: "pill-gray",
  LOGGED_OUT: "pill-gray",
  BANNED: "pill-red",
};

export default function SessionBadge() {
  const { t } = useApp();
  const [status, setStatus] = useState<string>("DISCONNECTED");

  useEffect(() => {
    let alive = true;
    async function tick() {
      try {
        const s = await api<{ status: string }>("/sessions/me");
        if (alive) setStatus(s.status);
      } catch {
        /* ignore */
      }
    }
    tick();
    const id = setInterval(tick, 5000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return <span className={cls[status] ?? "pill-gray"}>● {t(`status.${status}`)}</span>;
}
