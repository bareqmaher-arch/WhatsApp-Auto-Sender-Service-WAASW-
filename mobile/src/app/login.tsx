import { useMemo, useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { Screen, Button, CircleButton } from "@/ui/components";
import { Icon } from "@/ui/icons";
import { SettingsSheet } from "@/ui/SettingsSheet";
import { radius, space, font, type Palette } from "@/ui/theme";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { colors: c, lang } = useSettings();
  const s = useMemo(() => makeStyles(c), [c]);
  const tr = (ar: string, en: string) => (lang === "ar" ? ar : en);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  async function submit() {
    setError(""); setLoading(true);
    try {
      await signIn(email.trim(), password, mode, name.trim());
      router.replace("/(tabs)" as any);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }

  return (
    <Screen scroll={false} style={{ justifyContent: "center" }}>
      <View style={{ position: "absolute", top: 4, alignSelf: "flex-end" }}>
        <CircleButton node={<Icon name="gear" size={20} color={c.textPrimary} />} onPress={() => setSettingsOpen(true)} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={s.logoWrap}>
          <View style={s.logo}><Text style={{ color: c.accentText, fontSize: 28, fontWeight: "800" }}>W</Text></View>
          <Text style={s.brand}>WAASW</Text>
          <Text style={s.tag}>{tr("جدوِل رسائلك من السيرفر بأمان", "Schedule your messages from the server, safely")}</Text>
        </View>

        {mode === "register" && (
          <TextInput style={s.input} placeholder={tr("الاسم", "Name")} placeholderTextColor={c.textSecondary} value={name} onChangeText={setName} />
        )}
        <TextInput style={s.input} placeholder={tr("البريد الإلكتروني", "Email")} placeholderTextColor={c.textSecondary} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder={tr("كلمة المرور", "Password")} placeholderTextColor={c.textSecondary} secureTextEntry value={password} onChangeText={setPassword} />
        {error ? <Text style={s.err}>{error}</Text> : null}
        <Button label={loading ? "..." : mode === "login" ? tr("تسجيل الدخول", "Sign in") : tr("إنشاء حساب", "Create account")} onPress={submit} disabled={loading} style={{ marginTop: space.sm }} />
        <Pressable onPress={() => setMode(mode === "login" ? "register" : "login")} style={{ marginTop: space.md }}>
          <Text style={s.switch}>
            {mode === "login" ? tr("ليس لديك حساب؟ سجّل الآن", "No account? Register now") : tr("لديك حساب؟ سجّل الدخول", "Have an account? Sign in")}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Screen>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  logoWrap: { alignItems: "center", marginBottom: space.xl },
  logo: { width: 60, height: 60, borderRadius: 18, backgroundColor: c.accent, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  brand: { color: c.textPrimary, fontSize: 22, fontWeight: font.heavy },
  tag: { color: c.textSecondary, fontSize: 13, marginTop: 4, textAlign: "center" },
  input: { backgroundColor: c.card, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14, color: c.textPrimary, fontSize: 15, marginBottom: 10 },
  err: { color: c.danger, fontSize: 13, marginBottom: 6, textAlign: "center" },
  switch: { color: c.accent, textAlign: "center", fontSize: 14, fontWeight: font.semibold },
});
