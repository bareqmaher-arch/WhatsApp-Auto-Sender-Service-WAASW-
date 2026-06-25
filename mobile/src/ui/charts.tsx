import { View, Text } from "react-native";
import Svg, { Circle, Path, G } from "react-native-svg";
import { font } from "./theme";
import { useColors } from "@/lib/settings";

/* ---------- Donut stat (full circle progress) ---------- */
export function DonutStat({
  label,
  percent,
  color,
  size = 64,
  display,
}: {
  label: string;
  percent: number;
  color?: string;
  size?: number;
  display?: string;
}) {
  const c = useColors();
  const ring = color ?? c.accent;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, percent));
  const offset = circ * (1 - pct / 100);
  const center = size / 2;

  return (
    <View style={{ alignItems: "center", gap: 8 }}>
      <Text style={{ color: c.textSecondary, fontSize: 11, fontWeight: font.medium }} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${center}, ${center}`}>
            <Circle cx={center} cy={center} r={r} stroke={c.trackDark} strokeWidth={stroke} fill="none" />
            <Circle
              cx={center} cy={center} r={r} stroke={ring} strokeWidth={stroke} fill="none"
              strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            />
          </G>
        </Svg>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: c.textPrimary, fontSize: 13, fontWeight: font.bold }}>
            {display ?? `${Math.round(pct)}%`}
          </Text>
        </View>
      </View>
    </View>
  );
}

/* ---------- Half-circle gauge ---------- */
function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 180) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}
function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, endDeg);
  const end = polar(cx, cy, r, startDeg);
  const large = endDeg - startDeg <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`;
}

export function Gauge({ percent, label, size = 220 }: { percent: number; label?: string; size?: number }) {
  const c = useColors();
  const pct = Math.max(0, Math.min(100, percent));
  const stroke = 26;
  const w = size;
  const h = size / 2 + stroke;
  const cx = w / 2;
  const cy = size / 2 + stroke / 2;
  const r = (size - stroke) / 2;
  const valueEnd = (pct / 100) * 180;

  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={w} height={h}>
        <Path d={arcPath(cx, cy, r, 0, 180)} stroke={c.trackDark} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        {pct > 0 && (
          <Path d={arcPath(cx, cy, r, 0, valueEnd)} stroke={c.accent} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        )}
      </Svg>
      <View style={{ position: "absolute", bottom: 6, alignItems: "center" }}>
        <Text style={{ color: c.textPrimary, fontSize: 30, fontWeight: font.heavy }}>{Math.round(pct)}%</Text>
        {label ? <Text style={{ color: c.textSecondary, fontSize: 12, marginTop: 2 }}>{label}</Text> : null}
      </View>
    </View>
  );
}
