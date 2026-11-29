import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          DEFAULT: "#4A1622",
          light: "#F2D7D3",
          bg: "#FEFBF9",
        },
        blush: "#F2D7D3",
        text: "#2D1B2D",
        "text-light": "#6B5867",
        accent: "#8B3A5D",
        success: {
          DEFAULT: "#2F7D4F",
          light: "#e8f5ee",
        },
        error: {
          DEFAULT: "#B42318",
          light: "#fef2f2",
        },
        border: "#E8D5D1",
        card: "#FFFFFF",
      },
      fontFamily: {
        serif: ["Playfair Display", "Georgia", "Times New Roman", "serif"],
        sans:  ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card:       "0 1px 3px 0 rgba(74, 22, 34, 0.08)",
        "card-hover": "0 4px 12px 0 rgba(74, 22, 34, 0.12)",
        mic:        "0 8px 32px 0 rgba(74, 22, 34, 0.15)",
        "inner-sm": "inset 0 1px 3px 0 rgba(74, 22, 34, 0.04)",
      },
      borderRadius: {
        card: "16px",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
