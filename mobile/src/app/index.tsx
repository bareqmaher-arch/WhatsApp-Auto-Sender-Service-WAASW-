import { Redirect } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { useAuth } from "@/lib/auth";
import { useColors } from "@/lib/settings";

export default function Index() {
  const { ready, token } = useAuth();
  const c = useColors();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }
  return <Redirect href={(token ? "/(tabs)" : "/login") as any} />;
}
