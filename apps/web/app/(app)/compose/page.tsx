"use client";

import { useEffect, useState } from "react";
import { api, uploadMedia } from "@/lib/api";
import { useApp } from "@/lib/providers";
import RecipientPicker, {
  emptySelection,
  type PickContact,
  type PickGroup,
  type PickAudience,
  type RecipientSelection,
} from "@/components/RecipientPicker";

export default function ComposePage() {
  const { t, lang } = useApp();
  const [contacts, setContacts] = useState<PickContact[]>([]);
  const [groups, setGroups] = useState<PickGroup[]>([]);
  const [audiences, setAudiences] = useState<PickAudience[]>([]);

  const [sel, setSel] = useState<RecipientSelection>(emptySelection());

  const [body, setBody] = useState("");
  const [mediaAssetId, setMediaAssetId] = useState<string | null>(null);
  const [mediaName, setMediaName] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [sendAt, setSendAt] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<PickContact[]>("/contacts").then(setContacts).catch(() => {});
    api<PickGroup[]>("/groups").then(setGroups).catch(() => {});
    api<PickAudience[]>("/audiences").then(setAudiences).catch(() => {});
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await uploadMedia(file);
      setMediaAssetId(res.id);
      setMediaName(file.name);
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setMsg("");
    setBusy(true);
    try {
      const payload: any = {
        body: body || undefined,
        mediaAssetId: mediaAssetId || undefined,
        contactIds: [...sel.contacts],
        groupIds: [...sel.groups],
        audienceIds: [...sel.audiences],
      };
      if (when === "later") {
        if (!sendAt) throw new Error(t("compose.pickTime"));
        payload.sendAt = new Date(sendAt).toISOString();
      }
      const r = await api<{ targets: number; sendAt: string }>("/messages", {
        method: "POST",
        json: payload,
      });
      setMsg(
        when === "now"
          ? t("compose.sentNow", { n: r.targets })
          : t("compose.scheduled", {
              n: r.targets,
              t: new Date(r.sendAt).toLocaleString(lang),
            }),
      );
      setBody("");
      setMediaAssetId(null);
      setMediaName("");
      setSel(emptySelection());
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4">
        <h3 className="font-bold">{t("compose.recipients")}</h3>
        <RecipientPicker
          contacts={contacts}
          groups={groups}
          audiences={audiences}
          value={sel}
          onChange={setSel}
        />
      </div>

      <div className="card space-y-4">
        <h3 className="font-bold">{t("compose.message")}</h3>
        <textarea
          className="input min-h-28"
          placeholder={t("compose.bodyPlaceholder")}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        <div>
          <label className="btn-ghost cursor-pointer">
            📎 {t("compose.attach")}
            <input type="file" className="hidden" accept="image/*,video/*" onChange={onFile} />
          </label>
          {mediaName && <span className="mx-2 text-xs text-muted">{mediaName}</span>}
        </div>

        <div className="flex gap-2">
          <button
            className={when === "now" ? "btn-primary" : "btn-ghost"}
            onClick={() => setWhen("now")}
          >
            {t("compose.sendNow")}
          </button>
          <button
            className={when === "later" ? "btn-primary" : "btn-ghost"}
            onClick={() => setWhen("later")}
          >
            {t("compose.scheduleLater")}
          </button>
        </div>

        {when === "later" && (
          <input
            type="datetime-local"
            className="input"
            value={sendAt}
            onChange={(e) => setSendAt(e.target.value)}
          />
        )}

        <button className="btn-primary w-full" onClick={submit} disabled={busy}>
          {busy ? "..." : when === "now" ? t("compose.send") : t("compose.schedule")}
        </button>
        {msg && <p className="text-sm text-brand-700 dark:text-brand-100">{msg}</p>}
      </div>
    </div>
  );
}
