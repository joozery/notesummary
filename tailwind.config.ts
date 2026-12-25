import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
export default { darkMode: ["class"], content: ["./app/**/*.{ts,tsx}"], theme: { extend: { colors: { ink: "#0b1110", panel: "#121a18", line: "#24312d", mint: "#91e6bd", muted: "#8c9d96" }, boxShadow: { glow: "0 0 0 1px rgba(145,230,189,.08), 0 18px 45px rgba(0,0,0,.22)" } } }, plugins: [tailwindcssAnimate] } satisfies Config;
