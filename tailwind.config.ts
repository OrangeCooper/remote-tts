import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "SF Pro Display",
          "SF Pro Text",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif"
        ]
      },
      colors: {
        night: "#050507",
        graphite: "#101116",
        glass: "rgba(255,255,255,0.11)"
      },
      boxShadow: {
        glass: "0 28px 80px rgba(0, 0, 0, 0.45)",
        glow: "0 0 36px rgba(125, 190, 255, 0.25)"
      },
      keyframes: {
        aurora: {
          "0%, 100%": { transform: "translate3d(-3%, -2%, 0) scale(1)" },
          "50%": { transform: "translate3d(3%, 2%, 0) scale(1.06)" }
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" }
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.54", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.08)" }
        }
      },
      animation: {
        aurora: "aurora 18s ease-in-out infinite",
        float: "float 8s ease-in-out infinite",
        pulseSoft: "pulseSoft 1.6s ease-in-out infinite"
      }
    }
  },
  plugins: []
} satisfies Config;
