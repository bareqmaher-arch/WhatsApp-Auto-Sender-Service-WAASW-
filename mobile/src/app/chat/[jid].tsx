import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { CircleButton, Avatar } from "@/ui/components";
import { Icon } from "@/ui/icons";
import { MEDIA_LABEL, jidDigits, fmtTime } from "@/lib/format";

interface Message { id: string; body: string | null; type: string; fromMe: boolean; senderJid: string | null; timestamp: string; }
interface ContactRow { name: string | null; phone: string | null; waJid: string; }
interface GroupRow { subject: string | null; waJid: string; }

export default function ChatThread() {
  const { jid } = useLocalSearchParams<{ jid: string }>();
  const chatJid = decodeURIComponent(jid ?? "");
  const router = useRouter();
  const { colors: c, t } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const scrollRef = useRef<ScrollView>(null);

  const nameByJid = useMemo(() => {
    const m = new Map<string, string>();
    contacts.forEach((x) => m.set(x.waJid, x.name ?? `+${x.phone}`));
    groups.forEach((g) => m.set(g.waJid, g.subject ?? "👥"));
    return m;
  }, [contacts, groups]);
  const jidName = (j: string | null) => (!j ? "" : nameByJid.get(j) ?? jidDigits(j));
  const isGroup = chatJid.endsWith("@g.us");

  const load = useCallback(async () => {
    const rows = await api<Message[]>(`/chats/${encodeURIComponent(chatJid)}/messages?limit=60`).catch(() => []);
    setMessages(rows.slice().reverse());
  }, [chatJid]);

  useEffect(() => {
    api<ContactRow[]>("/contacts").then(setContacts).catch(() => {});
    api<GroupRow[]>("/groups").then(setGroups).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);
  useEffect(() => { scrollRef.current?.scrollToEnd({ animated: false }); }, [messages.length]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <View style={s.header}>
        <CircleButton node={<Icon name="close" size={18} color={c.textPrimary} />} onPress={() => router.back()} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.title} numberOfLines={1}>{jidName(chatJid)}</Text>
            <Text style={s.sub}>{isGroup ? t("chats.group") : t("chats.conv")}</Text>
          </View>
          <Avatar name={isGroup ? undefined : jidName(chatJid)} emoji={isGroup ? "👥" : undefined} size={40} />
        </View>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: space.md, paddingBottom: 30, gap: 8 }} showsVerticalScrollIndicator={false}>
        {messages.map((m) => {
          const text = m.body || (m.type !== "TEXT" ? MEDIA_LABEL[m.type] : "");
          const mediaLabel = m.body && m.type !== "TEXT" ? MEDIA_LABEL[m.type] : null;
          return (
            <View key={m.id} style={{ alignItems: m.fromMe ? "flex-end" : "flex-start" }}>
              <View style={[s.bubble, m.fromMe ? s.mine : s.theirs]}>
                {isGroup && !m.fromMe && m.senderJid && <Text style={s.sender}>{jidName(m.senderJid)}</Text>}
                {mediaLabel && <Text style={[s.media, m.fromMe && { color: c.accentText }]}>{mediaLabel}</Text>}
                <Text style={[s.body, m.fromMe && { color: c.accentText }]}>{text}</Text>
                <Text style={[s.time, m.fromMe && { color: "rgba(30,32,36,0.6)" }]}>{fmtTime(m.timestamp)}</Text>
              </View>
            </View>
          );
        })}
        {messages.length === 0 && <Text style={{ color: c.textSecondary, textAlign: "center", marginTop: 40 }}>{t("chats.noMsgs")}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line },
  title: { color: c.textPrimary, fontSize: 16, fontWeight: font.bold, maxWidth: 220 },
  sub: { color: c.textSecondary, fontSize: 11 },
  bubble: { maxWidth: "82%", borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 9 },
  mine: { backgroundColor: c.accent, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: c.card, borderBottomLeftRadius: 6 },
  sender: { color: c.info, fontSize: 11, fontWeight: font.bold, marginBottom: 2 },
  media: { color: c.textSecondary, fontSize: 12, marginBottom: 2 },
  body: { color: c.textPrimary, fontSize: 15 },
  time: { color: c.textSecondary, fontSize: 10, marginTop: 4 },
});
