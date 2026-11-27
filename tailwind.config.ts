import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        panel: "rgba(17, 24, 39, 0.85)",
        // 主題強調色（隨氣溫漸變，見 lib/theme.ts）；資料色階不使用這些值。
        accent: "var(--accent)",
        "accent-bg": "var(--accent-bg)",
        "accent-line": "var(--accent-line)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        panel: "14px",
      },
      boxShadow: {
        panel: "0 8px 32px -8px rgba(0, 0, 0, 0.55), 0 2px 8px -2px rgba(0, 0, 0, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
