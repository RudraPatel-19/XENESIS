import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: "#ff5500",
        muted: "#9ca3af",
        surface: "#141821",
        base: "#07080c",
      },
    },
  },
  plugins: [],
} satisfies Config;
