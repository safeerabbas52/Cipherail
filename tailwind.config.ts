import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          light: "#F8FAFC",
          dark: "#050b14",
        },
        deepSlate: "#050b14",
        card: {
          light: "#FFFFFF",
          dark: "#111827",
        },
        edge: {
          light: "#CBD5E1",
          dark: "#1F2937",
        },
        ink: {
          light: "#0F172A",
          dark: "#F8FAFC",
        },
        cyber: {
          amber: "#FACC15",
          cream: "#FEF08A",
          sky: "#38BDF8",
          slate: "#1E293B",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        drawer: "-16px 0 40px -12px rgba(0,0,0,0.25)",
        glow: "0 0 0 1px rgba(56,189,248,0.35), 0 8px 30px -8px rgba(56,189,248,0.35)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { opacity: "0", transform: "translateX(24px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        spin: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "slide-in": "slide-in 0.28s cubic-bezier(0.22,1,0.36,1)",
      },
    },
  },
  plugins: [],
};

export default config;
