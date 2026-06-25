import { useCallback, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, CircleButton, SectionTitle, StatusPill, Avatar, Button } from "@/ui/components";
import { Icon } from "@/ui/icons";
import { Gauge } from "@/ui/charts";
import { STATUS_LABEL, STATUS_TONE, MEDIA_LABEL, jidDigits, fmtDate } from "@/lib/format";

interface Msg { id: string; body: string | null; status: string; sendAt: string; targetJids: string[]; mediaAsset?: { type: string } | null; }
interface Me { session?: { phoneNumber: string | null; status: string } | null; }

const DAILY_LIMIT = 200;

export default function Status() {
  const router = useRouter();
  const { colors: c, t, lang } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [visible, setVisible] = useState(10);

  const STATE_LABEL: Record<string, string> = {
    CONNECTED: t("status.whatsapp") === "WhatsApp" ? "Connected" : "متصل",
    PENDING_QR: lang === "ar" ? "بانتظار المسح" : "Awaiting scan",
    CONNECTING: lang === "ar" ? "جارٍ الاتصال" : "Connecting",
    DISCONNECTED: lang === "ar" ? "غير متصل" : "Disconnected",
    LOGGED_OUT: lang === "ar" ? "مفصول" : "Logged out",
    BANNED: lang === "ar" ? "محظور" : "Banned",
  };

  const load = useCallback(async () => {
    const [m, profile] = await Promise.all([api<Msg[]>("/messages").catch(() => []), api<{ user: Me }>("/auth/me").then((r) => r.user).catch(() => null)]);
    setMsgs(m); setMe(profile);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const today = new Date().toDateString();
  const sentToday = msgs.filter((m) => m.status === "SENT" && new Date(m.sendAt).toDateString() === today).length;
  const usage = Math.min(100, Math.round((sentToday / DAILY_LIMIT) * 100));
  const riskLabel = usage < 40 ? t("risk.safe") : usage < 75 ? t("risk.medium") : t("risk.high");
  const history = [...msgs].filter((m) => m.status !== "SCHEDULED").sort((a, b) => +new Date(b.sendAt) - +new Date(a.sendAt));
  const shown = history.slice(0, visible);
  const status = me?.session?.status ?? "DISCONNECTED";
  const connected = status === "CONNECTED";

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
      >
        <View style={s.header}>
          <CircleButton node={<Icon name="link" size={20} color={c.textPrimary} />} onPress={() => router.push("/link" as any)} />
          <Text style={s.bigTitle}>{t("status.title")}</Text>
        </View>

        <Card style={{ marginTop: space.md, paddingVertical: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <StatusPill label={STATE_LABEL[status] ?? status} tone={connected ? "green" : status === "BANNED" ? "red" : "gray"} />
            <View style={{ alignItems: "flex-end" }}>
              <Text style={s.connLabel}>{t("status.whatsapp")}</Text>
              <Text style={s.connPhone}>{me?.session?.phoneNumber ? `+${me.session.phoneNumber}` : t("status.notLinked")}</Text>
            </View>
          </View>
        </Card>

        <Card style={{ marginTop: space.md, alignItems: "center" }}>
          <Text style={s.gaugeTitle}>{t("status.usage")}</Text>
          <Gauge percent={usage} label={`${sentToday} / ${DAILY_LIMIT} · ${riskLabel}`} />
        </Card>

        <View style={{ marginTop: space.lg }}>
          <SectionTitle title={t("status.log")} trailing={<Text style={s.counter}>{history.length}/{msgs.length}</Text>} />
          <Card style={{ paddingVertical: 6 }}>
            {history.length === 0 ? (
              <Text style={s.empty}>{t("status.noLog")}</Text>
            ) : (
              shown.map((m, i) => (
                <View key={m.id} style={[s.row, i < shown.length - 1 && s.rowBorder]}>
                  <View style={s.devIcon}><Text style={{ fontSize: 14 }}>{m.mediaAsset ? "📎" : "💬"}</Text></View>
                  <Avatar emoji="✉️" size={36} />
                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <Text style={s.rowName} numberOfLines={1}>{m.body || (m.mediaAsset ? MEDIA_LABEL[m.mediaAsset.type] : "—")}</Text>
                    <Text style={s.rowMeta}>{m.targetJids[0] ? jidDigits(m.targetJids[0]) : ""} · {fmtDate(m.sendAt)}</Text>
                  </View>
                  <StatusPill label={STATUS_LABEL[m.status] ?? m.status} tone={STATUS_TONE[m.status] ?? "gray"} />
                </View>
              ))
            )}
          </Card>
          {history.length > visible && (
            <Button label={t("loadMore")} variant="ghost" onPress={() => setVisible((v) => v + 10)} style={{ marginTop: 12 }} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bigTitle: { color: c.textPrimary, fontSize: 32, fontWeight: font.heavy },
  connLabel: { color: c.textSecondary, fontSize: 11 },
  connPhone: { color: c.textPrimary, fontSize: 14, fontWeight: font.semibold, marginTop: 2 },
  gaugeTitle: { color: c.textSecondary, fontSize: 14, fontWeight: font.semibold, marginBottom: 10 },
  counter: { color: c.textSecondary, fontSize: 14, fontWeight: font.bold },
  empty: { color: c.textSecondary, textAlign: "center", paddingVertical: 18 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 4 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: c.line },
  devIcon: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: c.cardElevated, alignItems: "center", justifyContent: "center", marginRight: 8 },
  rowName: { color: c.textPrimary, fontSize: 14, fontWeight: font.semibold },
  rowMeta: { color: c.textSecondary, fontSize: 11, marginTop: 2 },
});
