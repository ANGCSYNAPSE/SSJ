import type { Config } from "tailwindcss";
import profilePalette from "./src/lib/profile-palette.json";

/**
 * The profile's colours, one per colour it used to write out ("bg-pf-f47700" was "bg-[#f47700]"). Each reads a CSS variable
 * that a rank sets on the profile (see rankLook in src/lib/ranks.ts); with no rank it is the very same colour as before.
 */
const pf = Object.fromEntries(
  Object.keys(profilePalette).map((hex) => {
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return [hex, `rgb(var(--pf-${hex}, ${r} ${g} ${b}) / <alpha-value>)`];
  }),
);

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
        pf,
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#E87722",
          foreground: "#ffffff",
          dark: "#D16206",
        },
        secondary: {
          DEFAULT: "#f4f4f5",
          foreground: "#18181b",
        },
        maroon: {
          DEFAULT: "#6B1F1F",
          light: "#8B2E2E",
        },
        cream: {
          DEFAULT: "#FDF6EC",
          light: "#FFF8F1",
        },
        muted: {
          DEFAULT: "#f4f4f5",
          foreground: "#6B7280",
        },
        accent: {
          DEFAULT: "#f4f4f5",
          foreground: "#18181b",
        },
        border: "#E8DDD0",
      },
      fontFamily: {
        serif: ["EB Garamond", "Georgia", "serif"],
        sans: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
      container: {
        center: true,
        padding: "1.5rem",
        screens: {
          "2xl": "1440px",
        },
      },
      // A gentle zoom in and out that stays in place — used on the wizard's Next button.
      keyframes: {
        "soft-zoom": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.06)" },
        },
      },
      animation: {
        "soft-zoom": "soft-zoom 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
