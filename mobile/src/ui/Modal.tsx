import { ReactNode } from "react";
import { Modal as RNModal, View, Text, Pressable } from "react-native";
import { radius, space, font } from "./theme";
import { useColors } from "@/lib/settings";
import { Button } from "./components";

export function AppModal({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const c = useColors();
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: space.lg }}
        onPress={onClose}
      >
        <Pressable
          style={{ width: "100%", maxWidth: 420, backgroundColor: c.card, borderRadius: radius.xl, padding: space.lg }}
          onPress={() => {}}
        >
          {children}
        </Pressable>
      </Pressable>
    </RNModal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  danger = true,
  icon = "🗑️",
  onConfirm,
  onCancel,
  busy,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  icon?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const c = useColors();
  return (
    <AppModal visible={visible} onClose={onCancel}>
      <Text style={{ fontSize: 38, textAlign: "center" }}>{icon}</Text>
      <Text style={{ color: c.textPrimary, fontSize: 18, fontWeight: font.bold, textAlign: "center", marginTop: 10 }}>
        {title}
      </Text>
      <Text style={{ color: c.textSecondary, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 21 }}>
        {message}
      </Text>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
        <Button label={cancelLabel} variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
        <Button
          label={busy ? "..." : confirmLabel}
          variant={danger ? "danger" : "primary"}
          onPress={onConfirm}
          disabled={busy}
          style={{ flex: 1 }}
        />
      </View>
    </AppModal>
  );
}
