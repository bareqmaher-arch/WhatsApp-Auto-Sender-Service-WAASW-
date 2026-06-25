import { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, RefreshControl, ScrollView, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, CircleButton, SectionTitle, Avatar, Button } from "@/ui/components";
import { Icon } from "@/ui/icons";
import { DonutStat } from "@/ui/charts";
import { AppModal, ConfirmDialog } from "@/ui/Modal";
import { SettingsSheet } from "@/ui/SettingsSheet";
import { MEDIA_LABEL, jidDigits, fmtDate, fmtRemaining } from "@/lib/format";

interface Msg {
  id: string; body: string | null; status: string; sendAt: string;
  targetJids: string[]; mediaAsset?: { type: string } | null;
}
interface Me {
  name: string | null; email: string;
  session?: { phoneNumber: string | null; status: string } | null;
}

export default function Home() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { colors: c, t, lang } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [confirmDel, setConfirmDel] = useState<Msg | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [editMsg, setEditMsg] = useState<Msg | null>(null);
  const [editBody, setEditBody] = useState("");
  const [editDate, setEditDate] = useState<Date>(new Date());
  const [editBusy, setEditBusy] = useState(false);
  const [editErr, setEditErr] = useState("");
  const [pickerMode, setPickerMode] = useState<"date" | "time">("date");
  const [showPicker, setShowPicker] = useState(false);

  const load = useCallback(async () => {
    const [m, profile] = await Promise.all([
      api<Msg[]>("/messages").catch(() => []),
      api<{ user: Me }>("/auth/me").then((r) => r.user).catch(() => null),
    ]);
    setMsgs(m);
    setMe(profile);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const scheduled = msgs.filter((m) => m.status === "SCHEDULED");
  const sent = msgs.filter((m) => m.status === "SENT");
  const failed = msgs.filter((m) => m.status === "FAILED" || m.status === "PARTIAL");
  const total = msgs.length || 1;
  const successRate = sent.length + failed.length > 0 ? Math.round((sent.length / (sent.length + failed.length)) * 100) : 0;
  const upcoming = scheduled
    .filter((m) => new Date(m.sendAt).getTime() >= now - 60000)
    .sort((a, b) => +new Date(a.sendAt) - +new Date(b.sendAt))
    .slice(0, 8);

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  async function doDelete() {
    if (!confirmDel) return;
    setDelBusy(true);
    try { await api(`/messages/${confirmDel.id}`, { method: "DELETE" }); setConfirmDel(null); await load(); }
    catch {} finally { setDelBusy(false); }
  }

  function openEdit(m: Msg) { setEditErr(""); setEditMsg(m); setEditBody(m.body ?? ""); setEditDate(new Date(m.sendAt)); }

  function onPickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (event.type === "dismissed" || !selected) { setShowPicker(false); return; }
    if (pickerMode === "date") {
      const d = new Date(editDate);
      d.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setEditDate(d); setShowPicker(false); setPickerMode("time"); setTimeout(() => setShowPicker(true), 120);
    } else {
      const d = new Date(editDate);
      d.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setEditDate(d); setShowPicker(false);
    }
  }

  async function saveEdit() {
    if (!editMsg) return;
    setEditErr("");
    if (editDate.getTime() <= Date.now()) { setEditErr(t("edit.future")); return; }
    setEditBusy(true);
    try {
      await api(`/messages/${editMsg.id}`, { method: "PUT", json: { body: editBody || undefined, targetJids: editMsg.targetJids, sendAt: editDate.toISOString() } });
      setEditMsg(null); await load();
    } catch (e) { setEditErr((e as Error).message); } finally { setEditBusy(false); }
  }

  const fmtFull = (d: Date) => d.toLocaleString(lang, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
      >
        <View style={s.header}>
          <View style={s.actions}>
            <CircleButton node={<Icon name="link" size={20} color={c.textPrimary} />} onPress={() => router.push("/link" as any)} />
            <CircleButton node={<Icon name="gear" size={20} color={c.textPrimary} />} onPress={() => setSettingsOpen(true)} />
            <CircleButton node={<Icon name="logout" size={20} color={c.textPrimary} />} onPress={signOut} />
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.hi}>{t("home.greeting")}</Text>
            <Text style={s.name}>{me?.name ?? me?.email ?? ""}</Text>
          </View>
        </View>

        <Text style={s.bigTitle}>{t("home.title")}</Text>

        <Card style={{ marginTop: space.md }}>
          <View style={s.donutRow}>
            <DonutStat label={t("stat.scheduled")} percent={(scheduled.length / total) * 100} display={`${scheduled.length}`} />
            <DonutStat label={t("stat.sent")} percent={(sent.length / total) * 100} display={`${sent.length}`} color={c.success} />
            <DonutStat label={t("stat.failed")} percent={(failed.length / total) * 100} display={`${failed.length}`} color={c.danger} />
            <DonutStat label={t("stat.success")} percent={successRate} />
          </View>
        </Card>

        <View style={{ marginTop: space.lg }}>
          <SectionTitle title={t("home.upcoming")} trailing={<Text style={s.count}>{upcoming.length}</Text>} />
          {upcoming.length === 0 ? (
            <Card><Text style={s.empty}>{t("home.empty")}</Text></Card>
          ) : (
            upcoming.map((m) => (
              <MessageCard key={m.id} m={m} now={now} c={c} s={s} t={t}
                onEdit={() => openEdit(m)} onDelete={() => setConfirmDel(m)} />
            ))
          )}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={!!confirmDel}
        title={t("del.title")}
        message={t("del.msg")}
        confirmLabel={t("action.delete")}
        cancelLabel={t("common.cancel")}
        onConfirm={doDelete}
        onCancel={() => setConfirmDel(null)}
        busy={delBusy}
      />

      <AppModal visible={!!editMsg} onClose={() => setEditMsg(null)}>
        <Text style={s.editTitle}>{t("edit.title")}</Text>
        <TextInput style={s.editArea} placeholder={t("compose.placeholder")} placeholderTextColor={c.textSecondary} value={editBody} onChangeText={setEditBody} multiline />
        <Pressable onPress={() => { setPickerMode("date"); setShowPicker(true); }} style={s.timeRow}>
          <Text style={s.timeEdit}>{t("common.change")}</Text>
          <Text style={s.timeValue}>{fmtFull(editDate)}</Text>
        </Pressable>
        {editErr ? <Text style={s.editErr}>{editErr}</Text> : null}
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <Button label={t("common.cancel")} variant="ghost" onPress={() => setEditMsg(null)} style={{ flex: 1 }} />
          <Button label={editBusy ? "..." : t("common.save")} onPress={saveEdit} disabled={editBusy} style={{ flex: 1 }} />
        </View>
        {showPicker && <DateTimePicker value={editDate} mode={pickerMode} is24Hour={false} onChange={onPickerChange} />}
      </AppModal>

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </SafeAreaView>
  );
}

function MessageCard({
  m, now, c, s, t, onEdit, onDelete,
}: {
  m: Msg; now: number; c: Palette; s: any; t: (k: string) => string; onEdit: () => void; onDelete: () => void;
}) {
  const preview = m.body || (m.mediaAsset ? MEDIA_LABEL[m.mediaAsset.type] : "—");
  const first = m.targetJids[0] ? jidDigits(m.targetJids[0]) : "";
  const remaining = fmtRemaining(new Date(m.sendAt).getTime(), now);
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={s.cardTop}>
        <Avatar emoji={m.mediaAsset ? "📎" : "✉️"} size={46} />
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={s.cardTitle} numberOfLines={1}>{preview}</Text>
          <Text style={s.cardSub} numberOfLines={1}>{first}</Text>
        </View>
        <View style={s.countdownPill}><Text style={s.countdownText}>⏳ {remaining}</Text></View>
      </View>
      <View style={s.cardCols}>
        <Col label={t("col.recipients")} value={`${m.targetJids.length}`} s={s} />
        <Col label={t("col.type")} value={m.mediaAsset ? t("type.media") : t("type.text")} s={s} />
        <Col label={t("col.date")} value={fmtDate(m.sendAt)} s={s} />
      </View>
      <View style={s.cardActions}>
        <Pressable onPress={onEdit} style={[s.actionBtn, s.actionEdit]}>
          <View style={s.actionInner}><Icon name="edit" size={16} color={c.textPrimary} /><Text style={s.actionEditText}>{t("action.edit")}</Text></View>
        </Pressable>
        <Pressable onPress={onDelete} style={[s.actionBtn, s.actionDel]}>
          <View style={s.actionInner}><Icon name="trash" size={16} color={c.danger} /><Text style={s.actionDelText}>{t("action.delete")}</Text></View>
        </Pressable>
      </View>
    </Card>
  );
}

function Col({ label, value, s }: { label: string; value: string; s: any }) {
  return (
    <View>
      <Text style={s.colLabel}>{label}</Text>
      <Text style={s.colValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  actions: { flexDirection: "row", gap: 10 },
  hi: { color: c.textSecondary, fontSize: 13 },
  name: { color: c.textPrimary, fontSize: 16, fontWeight: font.bold },
  bigTitle: { color: c.textPrimary, fontSize: 32, fontWeight: font.heavy, marginTop: space.lg },
  donutRow: { flexDirection: "row", justifyContent: "space-between" },
  count: { color: c.accentText, backgroundColor: c.accent, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, fontWeight: "700", fontSize: 13, overflow: "hidden" },
  empty: { color: c.textSecondary, textAlign: "center", paddingVertical: 18 },
  cardTop: { flexDirection: "row", alignItems: "center" },
  cardTitle: { color: c.textPrimary, fontSize: 15, fontWeight: font.semibold },
  cardSub: { color: c.textSecondary, fontSize: 12, marginTop: 2 },
  countdownPill: { backgroundColor: "rgba(224,242,63,0.16)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  countdownText: { color: c.accent, fontSize: 12, fontWeight: font.bold },
  cardCols: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line },
  colLabel: { color: c.textSecondary, fontSize: 11 },
  colValue: { color: c.textPrimary, fontSize: 14, fontWeight: font.semibold, marginTop: 2 },
  cardActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  actionBtn: { flex: 1, borderRadius: radius.md, paddingVertical: 10, alignItems: "center" },
  actionInner: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  actionEdit: { backgroundColor: c.pill },
  actionEditText: { color: c.textPrimary, fontWeight: font.semibold, fontSize: 13 },
  actionDel: { backgroundColor: "rgba(229,72,77,0.14)" },
  actionDelText: { color: c.danger, fontWeight: font.semibold, fontSize: 13 },
  editTitle: { color: c.textPrimary, fontSize: 18, fontWeight: font.bold, textAlign: "center", marginBottom: 12 },
  editArea: { backgroundColor: c.bgDeep, borderRadius: radius.md, minHeight: 80, padding: 14, color: c.textPrimary, textAlignVertical: "top" },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, backgroundColor: c.bgDeep, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  timeEdit: { color: c.accent, fontWeight: font.bold, fontSize: 13 },
  timeValue: { color: c.textPrimary, fontSize: 14, fontWeight: font.semibold },
  editErr: { color: c.danger, fontSize: 13, textAlign: "center", marginTop: 10 },
});
