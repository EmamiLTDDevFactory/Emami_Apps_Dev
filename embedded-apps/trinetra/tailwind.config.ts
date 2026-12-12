import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      screens: {
        front: "700px",
      },
      colors: {
        paper: "#F7F4EC",
        "paper-raised": "#FBF9F3",
        ink: "#1E2761",
        "ink-muted": "#5B5744",
        rule: "#D8D2C0",
        "brand-tag": "#7A2E3B",
        "reasoning-ink": "#385C5A",
        "tag-ink": "#5C4E73",
        "stamp-high": "#C0432E",
        "stamp-medium": "#A6791F",
        "stamp-low": "#4A7A5D",
        "category-regulatory": "#1E2761",
        "category-competitor": "#3E5C89",
        "category-market": "#B8791E",
        "category-currency": "#A6503A",
      },
      fontFamily: {
        serif: ["Georgia", "Source Serif Pro", "Times New Roman", "Times", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
