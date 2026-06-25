import { useCallback, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, Avatar } from "@/ui/components";
import { MEDIA_LABEL, jidDigits, fmtDate } from "@/lib/format";

interface Chat { chatJid: string; count: number; lastAt: string | null; lastBody: string | null; lastType: string; lastFromMe: boolean; }
interface ContactRow { name: string | null; phone: string | null; waJid: string; }
interface GroupRow { subject: string | null; waJid: string; }

export default function Chats() {
  const router = useRouter();
  const { colors: c, t } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [q, setQ] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [cc, ct, g] = await Promise.all([
      api<Chat[]>("/chats").catch(() => []),
      api<ContactRow[]>("/contacts").catch(() => []),
      api<GroupRow[]>("/groups").catch(() => []),
    ]);
    setChats(cc); setContacts(ct); setGroups(g);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const nameByJid = useMemo(() => {
    const m = new Map<string, string>();
    contacts.forEach((x) => m.set(x.waJid, x.name ?? `+${x.phone}`));
    groups.forEach((g) => m.set(g.waJid, g.subject ?? "👥"));
    return m;
  }, [contacts, groups]);
  const jidName = (j: string) => nameByJid.get(j) ?? jidDigits(j);
  const isGroup = (j: string) => j.endsWith("@g.us");

  const filtered = chats.filter((x) => jidName(x.chatJid).toLowerCase().includes(q.trim().toLowerCase()));

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
      >
        <Text style={s.bigTitle}>{t("chats.title")}</Text>
        <TextInput style={s.search} placeholder={t("chats.search")} placeholderTextColor={c.textSecondary} value={q} onChangeText={setQ} />

        <View style={{ marginTop: space.md, gap: 10 }}>
          {filtered.length === 0 ? (
            <Card><Text style={s.empty}>{t("chats.empty")}</Text></Card>
          ) : (
            filtered.map((x) => {
              const preview = (x.lastFromMe ? `${t("chats.you")}: ` : "") + (x.lastBody || (x.lastType !== "TEXT" ? MEDIA_LABEL[x.lastType] : ""));
              return (
                <Card key={x.chatJid} style={s.row} onPress={() => router.push(`/chat/${encodeURIComponent(x.chatJid)}` as any)}>
                  <Avatar name={isGroup(x.chatJid) ? undefined : jidName(x.chatJid)} emoji={isGroup(x.chatJid) ? "👥" : undefined} size={48} />
                  <View style={{ flex: 1, marginHorizontal: 12 }}>
                    <Text style={s.name} numberOfLines={1}>{jidName(x.chatJid)}</Text>
                    <Text style={s.preview} numberOfLines={1}>{preview}</Text>
                  </View>
                  <Text style={s.date}>{fmtDate(x.lastAt)}</Text>
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  bigTitle: { color: c.textPrimary, fontSize: 32, fontWeight: font.heavy },
  search: { marginTop: space.md, backgroundColor: c.card, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, color: c.textPrimary },
  row: { flexDirection: "row", alignItems: "center" },
  name: { color: c.textPrimary, fontSize: 15, fontWeight: font.bold },
  preview: { color: c.textSecondary, fontSize: 12, marginTop: 3 },
  date: { color: c.textSecondary, fontSize: 11 },
  empty: { color: c.textSecondary, textAlign: "center", paddingVertical: 18 },
});
