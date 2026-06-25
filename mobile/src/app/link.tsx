import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, CircleButton, Button, PillTabs } from "@/ui/components";
import { Icon } from "@/ui/icons";

interface State { status: string; qr?: string | null; pairingCode?: string | null; phoneNumber?: string | null; }

export default function Link() {
  const router = useRouter();
  const { colors: c, lang } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const tr = (ar: string, en: string) => (lang === "ar" ? ar : en);

  const STATE_LABEL: Record<string, string> = {
    CONNECTED: tr("متصل", "Connected"), PENDING_QR: tr("بانتظار الربط", "Awaiting link"),
    CONNECTING: tr("جارٍ الاتصال", "Connecting"), DISCONNECTED: tr("غير متصل", "Disconnected"),
    LOGGED_OUT: tr("مفصول", "Logged out"), BANNED: tr("محظور", "Banned"),
  };

  const [state, setState] = useState<State>({ status: "DISCONNECTED" });
  const [method, setMethod] = useState("phone");
  const [phone, setPhone] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [editingPhone, setEditingPhone] = useState(false);
  const [pairMsg, setPairMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function poll() {
    try { const st = await api<State>("/sessions/me"); setState(st); if (st.pairingCode) setPairingCode(st.pairingCode); } catch {}
  }
  useEffect(() => { poll(); const id = setInterval(poll, 3000); return () => clearInterval(id); }, []);

  const connected = state.status === "CONNECTED";

  async function startQr() {
    setMsg(""); setBusy(true);
    try { await api("/sessions/logout", { method: "POST" }).catch(() => {}); await api("/sessions/connect", { method: "POST" }); }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(false); poll(); }
  }
  async function startPair() {
    const digits = phone.replace(/[^0-9]/g, "");
    if (digits.length < 8) { setPairMsg(tr("أدخل رقمك بصيغة دولية بدون + (مثل 9647xxxxxxxx)", "Enter your number in international format without + (e.g. 1xxxxxxxxxx)")); return; }
    setPairMsg(""); setPairingCode(null); setEditingPhone(false); setBusy(true);
    try { const r = await api<{ code: string }>("/sessions/pair", { method: "POST", json: { phoneNumber: digits } }); setPairingCode(r.code); }
    catch (e) { setPairMsg((e as Error).message); } finally { setBusy(false); poll(); }
  }
  async function copyCode() { if (!pairingCode) return; await Clipboard.setStringAsync(pairingCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }
  async function sync() {
    setSyncing(true); setMsg("");
    try { const r = await api<{ contacts: number; groups: number }>("/sessions/sync", { method: "POST" }); setMsg(tr(`تمت المزامنة: ${r.contacts} جهة و ${r.groups} كروب`, `Synced: ${r.contacts} contacts & ${r.groups} groups`)); }
    catch (e) { setMsg((e as Error).message); } finally { setSyncing(false); }
  }
  async function logout() { setPairingCode(null); await api("/sessions/logout", { method: "POST" }).catch(() => {}); poll(); }
  const fmtCode = (x: string) => (x.length === 8 ? `${x.slice(0, 4)}-${x.slice(4)}` : x);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={s.header}>
        <CircleButton node={<Icon name="close" size={18} color={c.textPrimary} />} onPress={() => router.back()} />
        <Text style={s.title}>{tr("ربط واتساب", "Link WhatsApp")}</Text>
      </View>

      <View style={{ padding: space.lg, gap: space.md }}>
        <Card style={{ paddingVertical: 22 }}>
          {connected ? (
            <View style={{ alignItems: "center" }}>
              <View style={s.okBadge}><Icon name="check" size={40} color={c.success} /></View>
              <Text style={s.ok}>{tr("متصل بنجاح", "Connected successfully")}</Text>
              {state.phoneNumber && <Text style={s.phone}>+{state.phoneNumber}</Text>}
            </View>
          ) : (
            <>
              <PillTabs tabs={[{ key: "phone", label: tr("رمز الهاتف", "Phone code") }, { key: "qr", label: tr("رمز QR", "QR code") }]} active={method} onChange={(k) => { setMethod(k); setMsg(""); }} />

              {method === "phone" ? (
                <View style={{ marginTop: 16 }}>
                  {pairingCode && !editingPhone ? (
                    <View style={{ alignItems: "center" }}>
                      <Text style={s.codeLabel}>{tr("اكتب هذا الرمز في واتساب", "Enter this code in WhatsApp")}</Text>
                      <Pressable onPress={copyCode}><Text style={s.code}>{fmtCode(pairingCode)}</Text></Pressable>
                      <Button label={copied ? tr("تم النسخ ✓", "Copied ✓") : tr("نسخ الرمز", "Copy code")} variant="ghost" onPress={copyCode} style={{ marginTop: 4 }} />
                      <Text style={s.steps}>{tr("واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز ←\n«الربط برقم الهاتف بدلاً من ذلك» ← أدخل الرمز", "WhatsApp → Settings → Linked devices → Link a device →\n'Link with phone number instead' → enter the code")}</Text>
                      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                        <Button label={tr("رمز جديد", "New code")} variant="ghost" onPress={startPair} disabled={busy} style={{ flex: 1 }} />
                        <Button label={tr("تغيير الرقم", "Change number")} variant="ghost" onPress={() => { setEditingPhone(true); setPairMsg(""); }} style={{ flex: 1 }} />
                      </View>
                      {pairMsg ? <Text style={s.pairErr}>{pairMsg}</Text> : null}
                    </View>
                  ) : (
                    <>
                      <Text style={s.inputLabel}>{tr("رقم هاتفك (دولي بدون +)", "Your phone (international, no +)")}</Text>
                      <TextInput style={s.input} placeholder="9647xxxxxxxx" placeholderTextColor={c.textSecondary} keyboardType="number-pad" value={phone} onChangeText={setPhone} />
                      <Button label={busy ? tr("جارٍ توليد الرمز…", "Generating code…") : tr("احصل على رمز الربط", "Get pairing code")} onPress={startPair} disabled={busy} style={{ marginTop: 12 }} />
                      <Text style={s.tip}>{tr("✅ الأنسب عند فتح التطبيق على نفس هاتف واتساب.", "✅ Best when the app is on the same phone as WhatsApp.")}</Text>
                      {pairMsg ? <Text style={s.pairErr}>{pairMsg}</Text> : null}
                    </>
                  )}
                </View>
              ) : (
                <View style={{ marginTop: 16, alignItems: "center" }}>
                  {state.qr ? (
                    <>
                      <View style={s.qrBox}><QRCode value={state.qr} size={210} backgroundColor="#fff" /></View>
                      <Text style={s.steps}>{tr("واتساب ← الأجهزة المرتبطة ← ربط جهاز ← امسح الرمز", "WhatsApp → Linked devices → Link a device → scan")}</Text>
                      <Text style={s.tip}>{tr("⚠️ يحتاج هاتفاً/جهازاً آخر للمسح.", "⚠️ Needs another device to scan.")}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={s.stateText}>{tr("الحالة", "Status")}: {STATE_LABEL[state.status] ?? state.status}</Text>
                      <Button label={busy ? tr("جارٍ التحضير…", "Preparing…") : tr("توليد رمز QR", "Generate QR")} onPress={startQr} disabled={busy} style={{ marginTop: 14 }} />
                    </>
                  )}
                </View>
              )}
            </>
          )}
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={s.cardTitle}>{tr("بعد الاتصال", "After connecting")}</Text>
          <Button label={syncing ? tr("جارٍ المزامنة…", "Syncing…") : tr("مزامنة جهات الاتصال والكروبات", "Sync contacts & groups")} onPress={sync} disabled={!connected || syncing} />
          {connected && <Button label={tr("فصل الحساب", "Unlink account")} variant="danger" onPress={logout} />}
          {msg ? <Text style={s.msg}>{msg}</Text> : null}
        </Card>

        <View style={s.warn}>
          <Text style={s.warnText}>{tr("⚠️ الربط غير رسمي وقد يعرّض رقمك للحظر مع الإرسال الكثيف. يوجد تأخير تلقائي وحدّ يومي.", "⚠️ Unofficial link; heavy sending may get your number banned. There is an automatic delay and daily limit.")}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg, paddingTop: 8, paddingBottom: 8 },
  title: { color: c.textPrimary, fontSize: 20, fontWeight: font.heavy },
  qrBox: { backgroundColor: "#fff", padding: 14, borderRadius: radius.md },
  steps: { color: c.textSecondary, fontSize: 12, marginTop: 14, textAlign: "center", lineHeight: 19 },
  tip: { color: c.accent, fontSize: 11, marginTop: 10, textAlign: "center" },
  okBadge: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(63,174,90,0.15)", borderWidth: 2, borderColor: c.success },
  ok: { color: c.success, fontSize: 17, fontWeight: font.bold, marginTop: 12 },
  phone: { color: c.textSecondary, marginTop: 4 },
  stateText: { color: c.textSecondary },
  inputLabel: { color: c.textSecondary, fontSize: 12, marginBottom: 6 },
  input: { backgroundColor: c.bgDeep, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 13, color: c.textPrimary, fontSize: 16, textAlign: "center", letterSpacing: 1 },
  codeLabel: { color: c.textSecondary, fontSize: 13 },
  code: { color: c.accent, fontSize: 38, fontWeight: "800", letterSpacing: 4, marginVertical: 10 },
  pairErr: { color: "#E8A23C", fontSize: 12, marginTop: 12, textAlign: "center", lineHeight: 18 },
  cardTitle: { color: c.textPrimary, fontSize: 15, fontWeight: font.bold },
  msg: { color: c.accent, fontSize: 13, textAlign: "center" },
  warn: { backgroundColor: "rgba(255,193,7,0.12)", borderRadius: radius.md, padding: 14 },
  warnText: { color: "#C99A3A", fontSize: 12, lineHeight: 19 },
});
