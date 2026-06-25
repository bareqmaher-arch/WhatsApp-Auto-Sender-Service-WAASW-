"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";

interface Chat {
  chatJid: string;
  count: number;
  lastAt: string | null;
  lastBody: string | null;
  lastType: string;
  lastFromMe: boolean;
}
interface Message {
  id: string;
  body: string | null;
  type: string;
  fromMe: boolean;
  senderJid: string | null;
  timestamp: string;
}
interface ContactRow { name: string | null; phone: string | null; waJid: string; }
interface GroupRow { subject: string | null; waJid: string; }

export default function ChatsPage() {
  const { t, lang } = useApp();
  const [chats, setChats] = useState<Chat[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [search, setSearch] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const nameByJid = useMemo(() => {
    const map = new Map<string, string>();
    contacts.forEach((c) => map.set(c.waJid, c.name ?? `+${c.phone}`));
    groups.forEach((g) => map.set(g.waJid, g.subject ?? "👥"));
    return map;
  }, [contacts, groups]);

  const jidName = (jid: string | null) =>
    !jid ? "" : nameByJid.get(jid) ?? `+${jid.split("@")[0]}`;
  const isGroup = (jid: string) => jid.endsWith("@g.us");

  async function loadChats() {
    try {
      setChats(await api<Chat[]>("/chats"));
    } catch {
      /* ignore */
    }
  }

  async function loadMessages(jid: string) {
    const rows = await api<Message[]>(`/chats/${encodeURIComponent(jid)}/messages?limit=50`);
    setMessages(rows.slice().reverse()); // oldest -> newest
  }

  useEffect(() => {
    loadChats();
    api<ContactRow[]>("/contacts").then(setContacts).catch(() => {});
    api<GroupRow[]>("/groups").then(setGroups).catch(() => {});
  }, []);

  // Poll chat list + open conversation every 5s.
  useEffect(() => {
    const id = setInterval(() => {
      loadChats();
      if (active) loadMessages(active).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (active) loadMessages(active).catch(() => {});
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages.length, active]);

  async function loadOlder() {
    if (!active || messages.length === 0) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0].timestamp;
      const rows = await api<Message[]>(
        `/chats/${encodeURIComponent(active)}/messages?limit=50&before=${encodeURIComponent(oldest)}`,
      );
      if (rows.length) setMessages([...rows.slice().reverse(), ...messages]);
    } finally {
      setLoadingOlder(false);
    }
  }

  function preview(c: { lastType: string; lastBody: string | null; lastFromMe: boolean }) {
    const txt = c.lastBody || (c.lastType !== "TEXT" ? t(`chats.media.${c.lastType}`) : "");
    return (c.lastFromMe ? `${t("chats.you")}: ` : "") + txt;
  }

  const filteredChats = chats.filter((c) =>
    jidName(c.chatJid).toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="card overflow-hidden p-0">
      <div className="grid h-[72vh] grid-cols-1 md:grid-cols-[300px_1fr]">
        {/* Chat list */}
        <div className="flex flex-col border-slate-100 dark:border-slate-700 md:border-e">
          <div className="p-3">
            <input
              className="input py-2 text-sm"
              placeholder={t("chats.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex-1 overflow-auto">
            {filteredChats.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">{t("chats.empty")}</p>
            ) : (
              filteredChats.map((c) => (
                <button
                  key={c.chatJid}
                  onClick={() => setActive(c.chatJid)}
                  className={`flex w-full items-center gap-3 px-3 py-3 text-start transition ${
                    active === c.chatJid
                      ? "bg-brand-50 dark:bg-slate-700"
                      : "hover-surface"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      isGroup(c.chatJid)
                        ? "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-300"
                        : "bg-brand-50 text-brand-600 dark:bg-slate-600 dark:text-brand-100"
                    }`}
                  >
                    {isGroup(c.chatJid) ? "👥" : jidName(c.chatJid).slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{jidName(c.chatJid)}</p>
                      {c.lastAt && (
                        <span className="shrink-0 text-[10px] text-muted">
                          {new Date(c.lastAt).toLocaleDateString(lang)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted">{preview(c)}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex flex-col bg-slate-50/50 dark:bg-slate-900/40">
          {!active ? (
            <div className="flex flex-1 items-center justify-center text-muted">
              💬 {t("chats.selectHint")}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-slate-600 dark:text-brand-100">
                  {isGroup(active) ? "👥" : jidName(active).slice(0, 1)}
                </div>
                <p className="font-semibold">{jidName(active)}</p>
              </div>

              <div className="flex-1 space-y-2 overflow-auto p-4">
                {messages.length >= 50 && (
                  <div className="text-center">
                    <button
                      className="btn-ghost px-3 py-1.5 text-xs"
                      onClick={loadOlder}
                      disabled={loadingOlder}
                    >
                      {loadingOlder ? "..." : t("chats.loadOlder")}
                    </button>
                  </div>
                )}
                {messages.map((m) => {
                  const text =
                    m.body ||
                    (m.type !== "TEXT" ? t(`chats.media.${m.type}`) : "");
                  const mediaLabel =
                    m.body && m.type !== "TEXT" ? t(`chats.media.${m.type}`) : null;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${m.fromMe ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-soft ${
                          m.fromMe
                            ? "bg-brand-500 text-white"
                            : "bg-white dark:bg-slate-800"
                        }`}
                      >
                        {isGroup(active) && !m.fromMe && m.senderJid && (
                          <p className="mb-0.5 text-[11px] font-semibold text-brand-600 dark:text-brand-300">
                            {jidName(m.senderJid)}
                          </p>
                        )}
                        {mediaLabel && (
                          <p className="mb-0.5 text-xs opacity-80">{mediaLabel}</p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{text}</p>
                        <p
                          className={`mt-1 text-[10px] ${
                            m.fromMe ? "text-white/70" : "text-muted"
                          }`}
                        >
                          {new Date(m.timestamp).toLocaleTimeString(lang, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
