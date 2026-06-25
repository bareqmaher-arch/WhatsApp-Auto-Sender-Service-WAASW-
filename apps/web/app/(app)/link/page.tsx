"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";

interface State {
  status: string;
  qr?: string | null;
  phoneNumber?: string | null;
}

export default function LinkPage() {
  const { t } = useApp();
  const [state, setState] = useState<State>({ status: "DISCONNECTED" });
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  async function poll() {
    try {
      setState(await api<State>("/sessions/me"));
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (state.qr && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, state.qr, { width: 240, margin: 1 });
    }
  }, [state.qr]);

  async function startLink() {
    setMsg("");
    await api("/sessions/connect", { method: "POST" });
    poll();
  }

  async function sync() {
    setSyncing(true);
    setMsg("");
    try {
      const r = await api<{ contacts: number; groups: number }>("/sessions/sync", {
        method: "POST",
      });
      setMsg(t("link.syncResult", { c: r.contacts, g: r.groups }));
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  async function logout() {
    await api("/sessions/logout", { method: "POST" });
    poll();
  }

  const connected = state.status === "CONNECTED";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card">
        <h3 className="mb-1 font-bold">{t("link.title")}</h3>
        <p className="mb-4 text-sm text-muted">{t("link.howto")}</p>

        {connected ? (
          <div className="rounded-2xl bg-green-50 p-6 text-center dark:bg-green-500/10">
            <p className="text-3xl">✅</p>
            <p className="mt-2 font-semibold text-green-700 dark:text-green-300">
              {t("link.connected")}
            </p>
            {state.phoneNumber && (
              <p className="text-sm text-muted" dir="ltr">+{state.phoneNumber}</p>
            )}
          </div>
        ) : state.qr ? (
          <div className="flex flex-col items-center gap-3">
            <canvas
              ref={canvasRef}
              className="rounded-2xl border border-slate-100 bg-white p-2 dark:border-slate-700"
            />
            <p className="text-sm text-muted">{t("link.scanHint")}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-8">
            <p className="text-sm text-muted">
              {t("link.state")}: {t(`status.${state.status}`)}
            </p>
            <button className="btn-primary" onClick={startLink}>
              {t("link.start")}
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="mb-1 font-bold">{t("link.afterTitle")}</h3>
        <p className="mb-4 text-sm text-muted">{t("link.afterHint")}</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary" onClick={sync} disabled={!connected || syncing}>
            {syncing ? t("link.syncing") : t("link.sync")}
          </button>
          {connected && (
            <button className="btn-danger" onClick={logout}>
              {t("link.disconnect")}
            </button>
          )}
        </div>
        {msg && <p className="mt-4 text-sm text-brand-700 dark:text-brand-200">{msg}</p>}

        <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          {t("link.warning")}
        </div>
      </div>
    </div>
  );
}
