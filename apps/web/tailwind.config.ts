import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          500: "#2f6bff",
          600: "#1f54e6",
          700: "#1a45bd",
        },
        accent: {
          400: "#7ed957",
          500: "#52c41a",
        },
        ink: "#0f172a",
        muted: "#64748b",
        surface: "#ffffff",
        canvas: "#eef1f6",
      },
      borderRadius: {
        xl2: "1.5rem",
      },
      boxShadow: {
        card: "0 10px 30px -12px rgba(15,23,42,0.12)",
        soft: "0 4px 16px -6px rgba(15,23,42,0.10)",
      },
      fontFamily: {
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
