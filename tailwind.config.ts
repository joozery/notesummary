import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

// color-mix lets opacity modifiers such as bg-foreground/40 work with CSS variable tokens.
const token = (name: string) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: token("background"),
        surface: token("surface"),
        foreground: token("foreground"),
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        secondary: token("secondary"),
        muted: token("muted"),
        border: token("border"),
      },
      fontFamily: { sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"] },
      borderRadius: { card: "22px" },
    },
  },
  plugins: [animate],
} satisfies Config;
