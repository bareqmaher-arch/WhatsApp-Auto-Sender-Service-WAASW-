import { useCallback, useMemo, useState } from "react";
import { View, Text, StyleSheet, TextInput, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { space, font, radius, type Palette } from "@/ui/theme";
import { Card, PillTabs, Avatar } from "@/ui/components";

interface Contact { id: string; name: string | null; phone: string | null; }
interface Group { id: string; subject: string | null; participantsCount: number; }

export default function Contacts() {
  const { colors: c, t } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const [tab, setTab] = useState("contacts");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [q, setQ] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [cc, g] = await Promise.all([api<Contact[]>("/contacts").catch(() => []), api<Group[]>("/groups").catch(() => [])]);
    setContacts(cc); setGroups(g);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ql = q.trim().toLowerCase();
  const fc = contacts.filter((x) => (x.name ?? "").toLowerCase().includes(ql) || (x.phone ?? "").includes(q));
  const fg = groups.filter((g) => (g.subject ?? "").toLowerCase().includes(ql));

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
      >
        <Text style={s.bigTitle}>{t("contacts.title")}</Text>

        <View style={{ marginTop: space.md }}>
          <PillTabs
            tabs={[{ key: "contacts", label: `${t("tab.contacts")} ${contacts.length}` }, { key: "groups", label: `${t("tab.groups")} ${groups.length}` }]}
            active={tab} onChange={setTab}
          />
        </View>

        <TextInput style={s.search} placeholder={t("common.search")} placeholderTextColor={c.textSecondary} value={q} onChangeText={setQ} />

        <View style={{ marginTop: space.md, gap: 10 }}>
          {tab === "contacts"
            ? fc.length === 0
              ? <Empty text={t("contacts.noContacts")} s={s} />
              : fc.map((x) => (
                  <Card key={x.id} style={s.row}>
                    <Avatar name={x.name ?? x.phone} size={44} />
                    <View style={{ flex: 1, marginHorizontal: 12 }}>
                      <Text style={s.name} numberOfLines={1}>{x.name ?? t("common.noName")}</Text>
                      <Text style={s.sub}>+{x.phone}</Text>
                    </View>
                  </Card>
                ))
            : fg.length === 0
              ? <Empty text={t("contacts.noGroups")} s={s} />
              : fg.map((g) => (
                  <Card key={g.id} style={s.row}>
                    <Avatar emoji="👥" size={44} />
                    <View style={{ flex: 1, marginHorizontal: 12 }}>
                      <Text style={s.name} numberOfLines={1}>{g.subject ?? t("chats.group")}</Text>
                      <Text style={s.sub}>{g.participantsCount} {t("members")}</Text>
                    </View>
                  </Card>
                ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Empty({ text, s }: { text: string; s: any }) {
  return <Card><Text style={s.emptyText}>{text}</Text></Card>;
}

const makeStyles = (c: Palette) => StyleSheet.create({
  bigTitle: { color: c.textPrimary, fontSize: 32, fontWeight: font.heavy },
  search: { marginTop: space.md, backgroundColor: c.card, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, color: c.textPrimary },
  row: { flexDirection: "row", alignItems: "center" },
  name: { color: c.textPrimary, fontSize: 15, fontWeight: font.semibold },
  sub: { color: c.textSecondary, fontSize: 12, marginTop: 2 },
  emptyText: { color: c.textSecondary, textAlign: "center", paddingVertical: 18 },
});
