import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          base: "#0F1923",
          card: "#16222E",
          hover: "#1C2D3E",
        },
        accent: {
          DEFAULT: "#E8620A",
          hover: "#C9540A",
          muted: "rgba(232,98,10,0.12)",
          border: "rgba(232,98,10,0.3)",
        },
        ink: {
          primary: "#E8E4DC",
          secondary: "#C8C4BC",
          muted: "rgba(232,228,220,0.4)",
          faint: "rgba(232,228,220,0.15)",
        },
        border: {
          DEFAULT: "rgba(255,255,255,0.07)",
          strong: "rgba(255,255,255,0.12)",
        },
        he50: "#E8620A",
        he100: "#6AABF0",
        noturno: "#B08FE0",
        feriado: "#F06070",
        success: "#5BD98A",
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
        mono: ["DM Mono", "monospace"],
        display: ["Syne", "sans-serif"],
      },
      borderRadius: {
        card: "12px",
        tag: "20px",
      },
    },
  },
  plugins: [],
};

export default config;