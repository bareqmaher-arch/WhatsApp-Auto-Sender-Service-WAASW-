"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";
import Modal from "@/components/Modal";

interface Msg {
  id: string;
  body: string | null;
  status: string;
  sendAt: string;
  targetJids: string[];
  mediaAsset?: { type: string } | null;
}
interface Profile {
  name: string | null;
  email: string;
  session?: { phoneNumber: string | null; status: string } | null;
}

const statusPill: Record<string, string> = {
  SCHEDULED: "pill-blue",
  SENDING: "pill-blue",
  SENT: "pill-green",
  PARTIAL: "pill-gray",
  FAILED: "pill-red",
  CANCELLED: "pill-gray",
};

export default function DashboardPage() {
  const { t, lang } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function loadMsgs() {
    setMsgs(await api<Msg[]>("/messages"));
  }

  useEffect(() => {
    loadMsgs().catch(() => {});
    api<{ user: Profile }>("/auth/me").then((r) => setProfile(r.user)).catch(() => {});
  }, []);

  const now = Date.now();
  const scheduled = msgs.filter((m) => m.status === "SCHEDULED");
  const sentToday = msgs.filter(
    (m) =>
      m.status === "SENT" &&
      new Date(m.sendAt).toDateString() === new Date().toDateString(),
  );
  const upcoming = scheduled
    .filter((m) => new Date(m.sendAt).getTime() >= now)
    .sort((a, b) => new Date(a.sendAt).getTime() - new Date(b.sendAt).getTime())
    .slice(0, 6);

  const stats = [
    { label: t("dash.scheduled"), value: scheduled.length, accent: "text-brand-600 dark:text-brand-200" },
    { label: t("dash.sentToday"), value: sentToday.length, accent: "text-green-600 dark:text-green-300" },
    { label: t("dash.total"), value: msgs.length, accent: "" },
  ];

  async function clearAll() {
    setClearing(true);
    try {
      await api("/messages", { method: "DELETE" });
      await loadMsgs();
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile + stats */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <p className="mb-3 text-sm font-bold">{t("profile.title")}</p>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-lg font-bold text-white">
              {(profile?.name ?? profile?.email ?? "?").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{profile?.name ?? t("profile.noName")}</p>
              <p className="truncate text-xs text-muted">{profile?.email}</p>
            </div>
          </div>
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{t("profile.phone")}</span>
              <span dir="ltr">
                {profile?.session?.phoneNumber
                  ? `+${profile.session.phoneNumber}`
                  : t("profile.notLinked")}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-2">
          {stats.map((s) => (
            <div key={s.label} className="card">
              <p className="text-sm text-muted">{s.label}</p>
              <p className={`mt-2 text-3xl font-bold ${s.accent}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming */}
      <div className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">{t("dash.upcoming")}</h3>
          <div className="flex gap-2">
            <Link href="/compose" className="btn-ghost">
              + {t("dash.newMessage")}
            </Link>
            <button
              className="btn-danger"
              onClick={() => setConfirmClear(true)}
              disabled={msgs.length === 0}
            >
              🗑️ {t("clearAll.btn")}
            </button>
          </div>
        </div>

        {upcoming.length === 0 ? (
          <p className="py-8 text-center text-muted">{t("dash.empty")}</p>
        ) : (
          <ul className="divide-rows">
            {upcoming.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {m.body || (m.mediaAsset ? `📎 ${m.mediaAsset.type}` : "—")}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(m.sendAt).toLocaleString(lang)} · {m.targetJids.length}{" "}
                    {t("dash.recipients")}
                  </p>
                </div>
                <span className={statusPill[m.status]}>{m.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={t("clearAll.title")}
        icon="🗑️"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setConfirmClear(false)}>
              {t("cancel")}
            </button>
            <button className="btn-danger" onClick={clearAll} disabled={clearing}>
              {clearing ? "..." : t("confirm")}
            </button>
          </>
        }
      >
        {t("clearAll.body")}
      </Modal>
    </div>
  );
}
