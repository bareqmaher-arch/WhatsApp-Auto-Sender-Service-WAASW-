import Svg, { Path, Circle, Rect, G } from "react-native-svg";
import { useColors } from "@/lib/settings";

export type IconName =
  | "home"
  | "contacts"
  | "compose"
  | "chats"
  | "status"
  | "link"
  | "logout"
  | "close"
  | "check"
  | "gear"
  | "sync"
  | "edit"
  | "trash"
  | "folder"
  | "image";

export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const c = useColors();
  color = color ?? c.textPrimary;
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  switch (name) {
    case "home": // 3x3 grid of dots
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <G fill={color}>
            {[5, 12, 19].map((y) =>
              [5, 12, 19].map((x) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} />),
            )}
          </G>
        </Svg>
      );

    case "contacts": // person
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={8} r={4} {...stroke} />
          <Path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6" {...stroke} />
        </Svg>
      );

    case "compose": // envelope
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={3} y={5} width={18} height={14} rx={2.5} {...stroke} />
          <Path d="M4 7l8 6 8-6" {...stroke} />
        </Svg>
      );

    case "chats": // chat bubble
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H9l-4 3v-3a2 2 0 01-1-2V6z" {...stroke} />
        </Svg>
      );

    case "status": // bar chart
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <G fill={color}>
            <Rect x={4} y={11} width={3.6} height={8} rx={1.4} />
            <Rect x={10.2} y={6} width={3.6} height={13} rx={1.4} />
            <Rect x={16.4} y={14} width={3.6} height={5} rx={1.4} />
          </G>
        </Svg>
      );

    case "link": // chain
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M10.5 13.5a3.5 3.5 0 005 0l3-3a3.5 3.5 0 00-5-5l-1.2 1.2" {...stroke} />
          <Path d="M13.5 10.5a3.5 3.5 0 00-5 0l-3 3a3.5 3.5 0 005 5l1.2-1.2" {...stroke} />
        </Svg>
      );

    case "logout": // exit arrow
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M14 6V5a2 2 0 00-2-2H6a2 2 0 00-2 2v14a2 2 0 002 2h6a2 2 0 002-2v-1" {...stroke} />
          <Path d="M10 12h10m0 0l-3.2-3.2M20 12l-3.2 3.2" {...stroke} />
        </Svg>
      );

    case "close": // X
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" {...stroke} />
        </Svg>
      );

    case "check": // checkmark
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M5 13l4.5 4.5L19 6.5" {...stroke} />
        </Svg>
      );

    case "sync": // circular arrows
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4.5 12a7.5 7.5 0 0112.8-5.3L20 9" {...stroke} />
          <Path d="M19.5 12a7.5 7.5 0 01-12.8 5.3L4 15" {...stroke} />
          <Path d="M20 5v4h-4M4 19v-4h4" {...stroke} />
        </Svg>
      );

    case "edit": // solid pencil
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            fill={color}
            d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
          />
        </Svg>
      );

    case "trash": // solid bin with X
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path fill={color} d="M8 3.5L9 2h6l1 1.5h4a1 1 0 010 2H4a1 1 0 010-2h4z" />
          <Path fill={color} d="M5 7h14l-1.05 13.1A2 2 0 0115.96 22H8.04a2 2 0 01-1.99-1.9L5 7z" />
          <Path
            stroke={c.card}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
            d="M9.8 11l4.4 5.4M14.2 11l-4.4 5.4"
          />
        </Svg>
      );

    case "folder": // solid folder
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            fill={color}
            d="M3 7a2 2 0 012-2h3.6a2 2 0 011.5.7l1 1.1H19a2 2 0 012 2v7.2a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
          />
        </Svg>
      );

    case "image": // photo with mountains
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={3} y={5} width={18} height={14} rx={2.5} {...stroke} />
          <Circle cx={8.5} cy={10} r={1.7} {...stroke} />
          <Path d="M4 17l4.5-4.5 3 3L16 10l4 4.5" {...stroke} />
        </Svg>
      );

    case "gear": // settings cog
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={3} {...stroke} />
          <Path
            d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
            {...stroke}
          />
        </Svg>
      );
  }
}
