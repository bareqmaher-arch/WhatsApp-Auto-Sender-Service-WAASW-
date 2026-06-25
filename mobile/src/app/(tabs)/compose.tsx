import { useCallback, useMemo, useState } from "react";
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { api, uploadMedia } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, PillTabs, Button, Avatar } from "@/ui/components";
import { Icon } from "@/ui/icons";

interface Contact { id: string; name: string | null; phone: string | null; }
interface Group { id: string; subject: string | null; }

export default function Compose() {
  const { colors: c, t, lang } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);

  const QUICK = [
    { key: "now", label: t("time.now"), ms: 0 },
    { key: "3h", label: t("time.3h"), ms: 3 * 3600e3 },
    { key: "1d", label: t("time.tomorrow"), ms: 24 * 3600e3 },
  ];

  const [tab, setTab] = useState("contacts");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selC, setSelC] = useState<Set<string>>(new Set());
  const [selG, setSelG] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [visibleRec, setVisibleRec] = useState(10);
  const [body, setBody] = useState("");
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [mediaName, setMediaName] = useState("");
  const [mediaKind, setMediaKind] = useState<"IMAGE" | "VIDEO" | "DOCUMENT" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [when, setWhen] = useState("now");
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [pickerMode, setPickerMode] = useState<"date" | "time">("date");
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setContacts(await api<Contact[]>("/contacts").catch(() => []));
    setGroups(await api<Group[]>("/groups").catch(() => []));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ql = q.trim().toLowerCase();
  const fc = useMemo(() => contacts.filter((x) => (x.name ?? "").toLowerCase().includes(ql) || (x.phone ?? "").includes(q)), [contacts, ql, q]);
  const fg = useMemo(() => groups.filter((g) => (g.subject ?? "").toLowerCase().includes(ql)), [groups, ql]);

  function toggle(set: Set<string>, setter: (x: Set<string>) => void, id: string) {
    const n = new Set(set); n.has(id) ? n.delete(id) : n.add(id); setter(n);
  }
  const totalSel = selC.size + selG.size;

  async function doUpload(file: { uri: string; name: string; type: string }) {
    setUploading(true); setMsg("");
    try { const r = await uploadMedia(file); setMediaId(r.id); setMediaName(r.fileName ?? file.name); setMediaKind(r.type); }
    catch (e) { setMsg("⚠️ " + (e as Error).message); } finally { setUploading(false); }
  }
  async function pickMedia() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setMsg(t("err.perm")); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images", "videos"], quality: 0.8 });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0]; const isVideo = a.type === "video";
    await doUpload({ uri: a.uri, name: a.fileName ?? (isVideo ? "video.mp4" : "image.jpg"), type: a.mimeType ?? (isVideo ? "video/mp4" : "image/jpeg") });
  }
  async function pickDocument() {
    const res = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    await doUpload({ uri: a.uri, name: a.name ?? "file", type: a.mimeType ?? "application/octet-stream" });
  }
  function removeMedia() { setMediaId(null); setMediaName(""); setMediaKind(null); }
  const mediaIcon = mediaKind === "IMAGE" ? "🖼️" : mediaKind === "VIDEO" ? "🎬" : "📄";

  function openCustom() {
    setWhen("custom"); setTempDate(customDate ?? new Date(Date.now() + 3600e3)); setPickerMode("date"); setShowPicker(true);
  }
  function onPickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (event.type === "dismissed" || !selected) { setShowPicker(false); return; }
    if (pickerMode === "date") {
      const d = new Date(tempDate); d.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setTempDate(d); setShowPicker(false); setPickerMode("time"); setTimeout(() => setShowPicker(true), 120);
    } else {
      const d = new Date(tempDate); d.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setCustomDate(d); setShowPicker(false);
    }
  }
  const fmtCustom = (d: Date) => d.toLocaleString(lang, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  async function submit() {
    setMsg("");
    if (when === "custom") {
      if (!customDate) { setMsg(t("err.pickTime")); return; }
      if (customDate.getTime() <= Date.now()) { setMsg(t("err.future")); return; }
    }
    setBusy(true);
    try {
      const payload: any = { body: body || undefined, mediaAssetId: mediaId || undefined, contactIds: [...selC], groupIds: [...selG] };
      let scheduled = false;
      if (when === "custom" && customDate) { payload.sendAt = customDate.toISOString(); scheduled = true; }
      else { const qx = QUICK.find((x) => x.key === when)!; if (qx.ms > 0) { payload.sendAt = new Date(Date.now() + qx.ms).toISOString(); scheduled = true; } }
      const r = await api<{ targets: number }>("/messages", { method: "POST", json: payload });
      setMsg(scheduled ? t("compose.scheduled", { n: r.targets }) : t("compose.sent", { n: r.targets }));
      setBody(""); removeMedia(); setSelC(new Set()); setSelG(new Set());
    } catch (e) { setMsg("⚠️ " + (e as Error).message); } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <Text style={s.bigTitle}>{t("compose.title")}</Text>

        <Card style={{ marginTop: space.md }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <Text style={s.cardTitle}>{t("compose.recipients")}</Text>
            {totalSel > 0 && <Text style={s.selBadge}>{totalSel}</Text>}
          </View>
          <PillTabs tabs={[{ key: "contacts", label: t("tab.contacts") }, { key: "groups", label: t("tab.groups") }]} active={tab} onChange={(k) => { setTab(k); setVisibleRec(10); }} />
          <TextInput style={s.search} placeholder={t("common.search")} placeholderTextColor={c.textSecondary} value={q} onChangeText={(v) => { setQ(v); setVisibleRec(10); }} />
          <View style={{ marginTop: 8 }}>
            {(tab === "contacts" ? fc : fg).slice(0, visibleRec).map((item: any) => {
              const id = item.id;
              const on = tab === "contacts" ? selC.has(id) : selG.has(id);
              const label = tab === "contacts" ? (item.name ?? `+${item.phone}`) : (item.subject ?? t("chats.group"));
              return (
                <Pressable key={id} onPress={() => (tab === "contacts" ? toggle(selC, setSelC, id) : toggle(selG, setSelG, id))} style={s.pickRow}>
                  <Avatar name={tab === "groups" ? undefined : label} emoji={tab === "groups" ? "👥" : undefined} size={34} />
                  <Text style={s.pickLabel} numberOfLines={1}>{label}</Text>
                  <View style={[s.check, on && s.checkOn]}>{on && <Text style={{ color: c.accentText, fontWeight: "800", fontSize: 12 }}>✓</Text>}</View>
                </Pressable>
              );
            })}
            {(tab === "contacts" ? fc : fg).length > visibleRec && (
              <Pressable onPress={() => setVisibleRec((v) => v + 10)} style={s.loadMore}>
                <Text style={s.loadMoreText}>{t("loadMore")}</Text>
              </Pressable>
            )}
          </View>
        </Card>

        <Card style={{ marginTop: space.md }}>
          <Text style={s.cardTitle}>{t("compose.message")}</Text>
          <TextInput style={s.textarea} placeholder={t("compose.placeholder")} placeholderTextColor={c.textSecondary} value={body} onChangeText={setBody} multiline />

          {mediaId ? (
            <View style={s.attachChip}>
              <Pressable onPress={removeMedia} style={s.attachRemove}><Text style={{ color: c.danger, fontWeight: "800" }}>✕</Text></Pressable>
              <Text style={s.attachName} numberOfLines={1}>{mediaName}</Text>
              <Text style={{ fontSize: 18 }}>{mediaIcon}</Text>
            </View>
          ) : (
            <View style={s.attachRow}>
              <Pressable onPress={pickMedia} disabled={uploading} style={s.attachBtn}>
                <View style={s.attachInner}><Icon name="image" size={18} color={c.textPrimary} /><Text style={s.attachBtnText}>{uploading ? t("attach.uploading") : t("attach.media")}</Text></View>
              </Pressable>
              <Pressable onPress={pickDocument} disabled={uploading} style={s.attachBtn}>
                <View style={s.attachInner}><Icon name="folder" size={18} color={c.textPrimary} /><Text style={s.attachBtnText}>{t("attach.file")}</Text></View>
              </Pressable>
            </View>
          )}

          <Text style={[s.cardTitle, { marginTop: 14, marginBottom: 8 }]}>{t("timing")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipsRow}>
            {QUICK.map((qx) => (
              <Pressable key={qx.key} onPress={() => setWhen(qx.key)} style={[s.chip, when === qx.key && s.chipOn]}>
                <Text style={[s.chipText, when === qx.key && s.chipTextOn]}>{qx.label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={openCustom} style={[s.chip, when === "custom" && s.chipOn]}>
              <Text style={[s.chipText, when === "custom" && s.chipTextOn]}>{t("time.custom")}</Text>
            </Pressable>
          </ScrollView>

          {when === "custom" && (
            <Pressable onPress={openCustom} style={s.customRow}>
              <Text style={s.customEdit}>{t("common.change")}</Text>
              <Text style={s.customValue}>{customDate ? fmtCustom(customDate) : t("err.pickTime")}</Text>
            </Pressable>
          )}
          {showPicker && <DateTimePicker value={tempDate} mode={pickerMode} is24Hour={false} minimumDate={pickerMode === "date" ? new Date() : undefined} onChange={onPickerChange} />}
        </Card>

        <Button label={busy ? "..." : when === "now" ? t("btn.send") : t("btn.schedule")} onPress={submit} disabled={busy || uploading || totalSel === 0} style={{ marginTop: space.md }} />
        {when === "custom" && customDate && <Text style={s.scheduleHint}>{t("compose.willSend", { t: fmtCustom(customDate) })}</Text>}
        {msg ? <Text style={s.msg}>{msg}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  bigTitle: { color: c.textPrimary, fontSize: 32, fontWeight: font.heavy },
  cardTitle: { color: c.textPrimary, fontSize: 15, fontWeight: font.bold },
  selBadge: { color: c.accentText, backgroundColor: c.accent, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999, fontWeight: "700", fontSize: 12, overflow: "hidden" },
  search: { marginTop: 10, backgroundColor: c.bgDeep, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, color: c.textPrimary },
  loadMore: { marginTop: 6, paddingVertical: 10, alignItems: "center", borderRadius: radius.md, backgroundColor: c.bgDeep },
  loadMoreText: { color: c.accent, fontWeight: font.bold, fontSize: 13 },
  pickRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 10 },
  pickLabel: { flex: 1, color: c.textPrimary, fontSize: 14 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: c.pillBorder, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: c.accent, borderColor: c.accent },
  textarea: { marginTop: 10, backgroundColor: c.bgDeep, borderRadius: radius.md, minHeight: 90, padding: 14, color: c.textPrimary, textAlignVertical: "top" },
  attachRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  attachBtn: { flex: 1, backgroundColor: c.bgDeep, borderRadius: radius.md, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: c.pillBorder },
  attachInner: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  attachBtnText: { color: c.textPrimary, fontWeight: font.semibold, fontSize: 13 },
  attachChip: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, backgroundColor: c.bgDeep, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  attachName: { flex: 1, color: c.textPrimary, fontSize: 13 },
  attachRemove: { width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(229,72,77,0.14)", alignItems: "center", justifyContent: "center" },
  chipsRow: { flexDirection: "row", gap: 8, paddingVertical: 2 },
  chip: { backgroundColor: c.pill, borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8, borderWidth: 1, borderColor: c.pillBorder },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  chipText: { color: c.textSecondary, fontWeight: font.semibold, fontSize: 13 },
  chipTextOn: { color: c.accentText },
  customRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, backgroundColor: c.bgDeep, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  customEdit: { color: c.accent, fontWeight: font.bold, fontSize: 13 },
  customValue: { color: c.textPrimary, fontSize: 14, fontWeight: font.semibold },
  scheduleHint: { color: c.textSecondary, textAlign: "center", marginTop: 10, fontSize: 12 },
  msg: { color: c.textPrimary, textAlign: "center", marginTop: 12, fontSize: 14 },
});
