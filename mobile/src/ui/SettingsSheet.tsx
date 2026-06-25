import { View, Text, Pressable, Linking } from "react-native";
import { AppModal } from "./Modal";
import { radius, font } from "./theme";
import { useSettings } from "@/lib/settings";

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (k: T) => void;
}) {
  const { colors: c } = useSettings();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.pill, borderRadius: radius.pill, padding: 5, gap: 4 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{
              flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: radius.pill,
              backgroundColor: on ? c.accent : "transparent",
            }}
          >
            <Text style={{ color: on ? c.accentText : c.textSecondary, fontWeight: font.bold, fontSize: 14 }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const GITHUB_URL = "https://github.com/bareqmaher-arch";

export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang, theme, setLang, setTheme, t, colors: c } = useSettings();
  return (
    <AppModal visible={visible} onClose={onClose}>
      <Text style={{ color: c.textPrimary, fontSize: 20, fontWeight: font.heavy, textAlign: "center", marginBottom: 18 }}>
        {t("settings.title")}
      </Text>

      <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: font.semibold, marginBottom: 8 }}>
        {t("settings.language")}
      </Text>
      <Segmented
        options={[{ key: "ar", label: t("lang.ar") }, { key: "en", label: t("lang.en") }]}
        value={lang}
        onChange={setLang}
      />

      <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: font.semibold, marginTop: 18, marginBottom: 8 }}>
        {t("settings.theme")}
      </Text>
      <Segmented
        options={[{ key: "light", label: `☀️ ${t("theme.light")}` }, { key: "dark", label: `🌙 ${t("theme.dark")}` }]}
        value={theme}
        onChange={setTheme}
      />

      <Pressable onPress={onClose} style={{ marginTop: 22, alignItems: "center", paddingVertical: 12, borderRadius: radius.pill, backgroundColor: c.accent }}>
        <Text style={{ color: c.accentText, fontWeight: font.bold, fontSize: 15 }}>{lang === "ar" ? "تم" : "Done"}</Text>
      </Pressable>

      <Text style={{ color: c.textSecondary, fontSize: 12, textAlign: "center", marginTop: 18 }}>
        {lang === "ar" ? "تطوير بواسطة " : "Developed by "}
        <Text onPress={() => Linking.openURL(GITHUB_URL)} style={{ color: c.accent, fontWeight: font.bold }}>
          {lang === "ar" ? "بارق ماهر" : "Bareq Maher"}
        </Text>
      </Text>
    </AppModal>
  );
}
