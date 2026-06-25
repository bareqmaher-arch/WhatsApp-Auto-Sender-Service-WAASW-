"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";

interface Contact { id: string; name: string | null; phone: string | null; }
interface Group { id: string; subject: string | null; participantsCount: number; }

export default function ContactsPage() {
  const { t } = useApp();
  const [tab, setTab] = useState<"contacts" | "groups">("contacts");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    api<Contact[]>("/contacts").then(setContacts).catch(() => {});
    api<Group[]>("/groups").then(setGroups).catch(() => {});
  }, []);

  const ql = q.trim().toLowerCase();
  const filteredContacts = contacts.filter(
    (c) => (c.name ?? "").toLowerCase().includes(ql) || (c.phone ?? "").includes(q),
  );
  const filteredGroups = groups.filter((g) =>
    (g.subject ?? "").toLowerCase().includes(ql),
  );

  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            className={tab === "contacts" ? "btn-primary" : "btn-ghost"}
            onClick={() => setTab("contacts")}
          >
            {t("contacts.tabContacts")} ({contacts.length})
          </button>
          <button
            className={tab === "groups" ? "btn-primary" : "btn-ghost"}
            onClick={() => setTab("groups")}
          >
            {t("contacts.tabGroups")} ({groups.length})
          </button>
        </div>
        <input
          className="input max-w-xs"
          placeholder={t("contacts.search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {tab === "contacts" ? (
        <ul className="divide-rows">
          {filteredContacts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-slate-700 dark:text-brand-100">
                {(c.name ?? c.phone ?? "?").slice(0, 1)}
              </div>
              <div>
                <p className="font-medium">{c.name ?? t("profile.noName")}</p>
                <p className="text-xs text-muted" dir="ltr">+{c.phone}</p>
              </div>
            </li>
          ))}
          {filteredContacts.length === 0 && (
            <p className="py-8 text-center text-muted">{t("contacts.noContacts")}</p>
          )}
        </ul>
      ) : (
        <ul className="divide-rows">
          {filteredGroups.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-300">
                👥
              </div>
              <div>
                <p className="font-medium">{g.subject ?? t("aud.group")}</p>
                <p className="text-xs text-muted">
                  {g.participantsCount} {t("contacts.members")}
                </p>
              </div>
            </li>
          ))}
          {filteredGroups.length === 0 && (
            <p className="py-8 text-center text-muted">{t("contacts.noGroups")}</p>
          )}
        </ul>
      )}
    </div>
  );
}
