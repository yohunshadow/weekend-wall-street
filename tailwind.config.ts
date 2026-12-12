import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#123b6b",
        "paper-2": "#0f2a4a",
        ink: "#eef2f5",
        "ink-2": "#cfdbe7",
        muted: "#a9bfd8",
        rule: "#7f9fc4",
        "rule-soft": "#3d6898",
        accent: "#ffd23f",
        emerald: "#6ee7b7",
        crimson: "#f88379",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Gloock", "ui-serif", "serif"],
        sans: ["var(--font-sans)", "Archivo", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
