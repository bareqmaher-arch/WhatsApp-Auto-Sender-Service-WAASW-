import { Tabs, Redirect } from "expo-router";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { radius, font } from "@/ui/theme";
import { Icon, type IconName } from "@/ui/icons";

const META: Record<string, { icon: IconName; key: string }> = {
  index: { icon: "home", key: "nav.home" },
  contacts: { icon: "contacts", key: "nav.contacts" },
  compose: { icon: "compose", key: "nav.compose" },
  chats: { icon: "chats", key: "nav.chats" },
  status: { icon: "status", key: "nav.status" },
};

function TabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { colors: c, t } = useSettings();
  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center", paddingHorizontal: 16, paddingBottom: insets.bottom || 12 }}>
      <View
        style={{
          flexDirection: "row", backgroundColor: c.bgDeep, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 8,
          borderWidth: 1, borderColor: c.line, width: "100%", justifyContent: "space-around",
          shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10,
        }}
      >
        {state.routes.map((route: any, i: number) => {
          const meta = META[route.name];
          if (!meta) return null;
          const focused = state.index === i;
          return (
            <Pressable
              key={route.key}
              style={{ alignItems: "center", gap: 4, flex: 1 }}
              onPress={() => {
                const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigation.navigate(route.name as never);
              }}
            >
              <View
                style={{
                  width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
                  borderWidth: 3, borderColor: focused ? c.accent : "transparent",
                }}
              >
                <Icon name={meta.icon} size={20} color={focused ? c.accent : c.textSecondary} />
              </View>
              <Text style={{ color: focused ? c.textPrimary : c.textSecondary, fontSize: 10, fontWeight: focused ? font.bold : font.medium }} numberOfLines={1}>
                {t(meta.key)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, token } = useAuth();
  if (ready && !token) return <Redirect href={"/login" as any} />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="contacts" />
      <Tabs.Screen name="compose" />
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="status" />
    </Tabs>
  );
}
