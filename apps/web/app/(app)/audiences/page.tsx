"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/providers";

interface Contact { id: string; name: string | null; phone: string | null; }
interface Group { id: string; subject: string | null; }
interface Member { type: string; contact?: Contact | null; group?: Group | null; }
interface Audience { id: string; name: string; members: Member[]; }

export default function AudiencesPage() {
  const { t } = useApp();
  const [audiences, setAudiences] = useState<Audience[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [selC, setSelC] = useState<Set<string>>(new Set());
  const [selG, setSelG] = useState<Set<string>>(new Set());
  const [qc, setQc] = useState("");
  const [qg, setQg] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setAudiences(await api<Audience[]>("/audiences"));
  }

  useEffect(() => {
    load().catch(() => {});
    api<Contact[]>("/contacts").then(setContacts).catch(() => {});
    api<Group[]>("/groups").then(setGroups).catch(() => {});
  }, []);

  function toggle(set: Set<string>, setter: (s: Set<string>) => void, id: string) {
    const n = new Set(set);
    n.has(id) ? n.delete(id) : n.add(id);
    setter(n);
  }

  async function create() {
    setMsg("");
    if (!name.trim()) return setMsg(t("aud.enterName"));
    try {
      await api("/audiences", {
        method: "POST",
        json: { name, contactIds: [...selC], groupIds: [...selG] },
      });
      setName("");
      setSelC(new Set());
      setSelG(new Set());
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function remove(id: string) {
    await api(`/audiences/${id}`, { method: "DELETE" });
    await load();
  }

  const fc = contacts.filter((c) =>
    (c.name ?? `+${c.phone}`).toLowerCase().includes(qc.trim().toLowerCase()),
  );
  const fg = groups.filter((g) =>
    (g.subject ?? "").toLowerCase().includes(qg.trim().toLowerCase()),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4">
        <h3 className="font-bold">{t("aud.create")}</h3>
        <input
          className="input"
          placeholder={t("aud.namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <p className="mb-1 text-sm font-medium">{t("aud.contacts")}</p>
          <input
            className="input mb-2 py-2 text-sm"
            placeholder={t("compose.search")}
            value={qc}
            onChange={(e) => setQc(e.target.value)}
          />
          <div className="max-h-32 overflow-auto rounded-2xl border border-slate-100 p-2 dark:border-slate-700">
            {fc.map((c) => (
              <label key={c.id} className="flex items-center gap-2 px-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={selC.has(c.id)}
                  onChange={() => toggle(selC, setSelC, c.id)}
                />
                {c.name ?? `+${c.phone}`}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">{t("aud.groups")}</p>
          <input
            className="input mb-2 py-2 text-sm"
            placeholder={t("compose.search")}
            value={qg}
            onChange={(e) => setQg(e.target.value)}
          />
          <div className="max-h-32 overflow-auto rounded-2xl border border-slate-100 p-2 dark:border-slate-700">
            {fg.map((g) => (
              <label key={g.id} className="flex items-center gap-2 px-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={selG.has(g.id)}
                  onChange={() => toggle(selG, setSelG, g.id)}
                />
                {g.subject ?? t("aud.group")}
              </label>
            ))}
          </div>
        </div>
        <button className="btn-primary w-full" onClick={create}>
          {t("aud.save")}
        </button>
        {msg && <p className="text-sm text-red-600 dark:text-red-300">{msg}</p>}
      </div>

      <div className="card">
        <h3 className="mb-4 font-bold">{t("aud.saved")}</h3>
        {audiences.length === 0 ? (
          <p className="py-8 text-center text-muted">{t("aud.empty")}</p>
        ) : (
          <ul className="space-y-3">
            {audiences.map((a) => (
              <li key={a.id} className="rounded-2xl surface-soft p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{a.name}</p>
                  <button
                    className="text-sm text-red-600 dark:text-red-300"
                    onClick={() => remove(a.id)}
                  >
                    {t("aud.delete")}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {a.members.length} {t("aud.items")} (
                  {t("aud.contactsCount", {
                    n: a.members.filter((m) => m.type === "CONTACT").length,
                  })}
                  ,{" "}
                  {t("aud.groupsCount", {
                    n: a.members.filter((m) => m.type === "GROUP").length,
                  })}
                  )
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
