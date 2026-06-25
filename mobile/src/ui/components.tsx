import { ReactNode } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ViewStyle,
  TextStyle,
  StyleProp,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { radius, space, font, shadow } from "./theme";
import { useColors } from "@/lib/settings";

/* ---------- Screen ---------- */
export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ padding: space.lg, paddingBottom: 120 }, style]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, padding: space.lg }, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/* ---------- Text helpers ---------- */
export function Title({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return <Text style={[{ color: c.textPrimary, fontSize: 30, fontWeight: font.heavy }, style]}>{children}</Text>;
}
export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return <Text style={[{ color: c.textSecondary, fontSize: 13 }, style]}>{children}</Text>;
}
export function SectionTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: space.sm }}>
      <Text style={{ color: c.textPrimary, fontSize: 17, fontWeight: font.bold }}>{title}</Text>
      {trailing}
    </View>
  );
}

/* ---------- Card ---------- */
export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const c = useColors();
  const Comp: any = onPress ? Pressable : View;
  return (
    <Comp
      onPress={onPress}
      style={[{ backgroundColor: c.card, borderRadius: radius.lg, padding: space.md }, shadow.card, style]}
    >
      {children}
    </Comp>
  );
}

/* ---------- Circle icon button ---------- */
export function CircleButton({
  icon,
  node,
  onPress,
  size = 44,
}: {
  icon?: string;
  node?: ReactNode;
  onPress?: () => void;
  size?: number;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: c.pill, borderWidth: 1, borderColor: c.pillBorder,
      }}
    >
      {node ?? <Text style={{ color: c.textPrimary, fontSize: 18 }}>{icon}</Text>}
    </Pressable>
  );
}

/* ---------- Pill tabs (segmented) ---------- */
export function PillTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (k: string) => void;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.pill, borderRadius: radius.pill, padding: 4, gap: 2 }}>
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: on ? c.cardWhite : "transparent" }}
          >
            <Text style={{ color: on ? c.textOnWhite : c.textSecondary, fontWeight: font.semibold, fontSize: 13 }}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Buttons ---------- */
export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const bg = variant === "primary" ? c.accent : variant === "ghost" ? c.pill : c.danger;
  const fg = variant === "primary" ? c.accentText : variant === "ghost" ? c.textPrimary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        { borderRadius: radius.pill, paddingVertical: 15, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", backgroundColor: bg },
        variant === "ghost" && { borderWidth: 1, borderColor: c.pillBorder },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text style={{ fontWeight: font.bold, fontSize: 15, color: fg }}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Status pill ---------- */
export function StatusPill({ label, tone = "lime" }: { label: string; tone?: "lime" | "green" | "blue" | "gray" | "red" }) {
  const c = useColors();
  const map: Record<string, { bg: string; fg: string }> = {
    lime: { bg: "rgba(224,242,63,0.18)", fg: c.accent },
    green: { bg: "rgba(63,174,90,0.16)", fg: c.success },
    blue: { bg: "rgba(59,130,246,0.16)", fg: c.info },
    gray: { bg: "rgba(120,128,140,0.16)", fg: c.textSecondary },
    red: { bg: "rgba(229,72,77,0.16)", fg: c.danger },
  };
  const p = map[tone];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: p.bg }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: p.fg }} />
      <Text style={{ fontSize: 12, fontWeight: font.semibold, color: p.fg }}>{label}</Text>
    </View>
  );
}

/* ---------- Avatar ---------- */
const AV_COLORS = ["#F2C14E", "#7FB7FF", "#9BE36B", "#FF9DA7", "#C8A8FF", "#E9FB57"];
export function Avatar({
  name,
  size = 46,
  square = true,
  emoji,
}: {
  name?: string | null;
  size?: number;
  square?: boolean;
  emoji?: string;
}) {
  const c = useColors();
  const letter = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  const bg = AV_COLORS[(letter.charCodeAt(0) || 0) % AV_COLORS.length];
  return (
    <View
      style={{
        width: size, height: size, borderRadius: square ? size * 0.32 : size / 2,
        backgroundColor: emoji ? c.cardElevated : bg, alignItems: "center", justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.42, fontWeight: "700", color: emoji ? c.textPrimary : "#26282C" }}>
        {emoji ?? letter}
      </Text>
    </View>
  );
}
