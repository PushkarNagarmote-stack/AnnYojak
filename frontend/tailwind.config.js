/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Template-matched semantic tokens (driven by CSS custom properties in index.css)
        canvas: "var(--background)",
        frame: "var(--frame)",
        surface: "var(--frame)",
        muted: "var(--muted)",
        border: "var(--border)",
        ink: {
          DEFAULT: "var(--foreground)",
          muted: "var(--muted-foreground)",
          subtle: "var(--subtle)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          lime: "#a8d946",
          soft: "var(--card-secondary)",
        },
        "card-primary": "var(--card-primary)",
        "card-secondary": "var(--card-secondary)",
        "card-fg": "var(--card-foreground)",
        "card-fg-muted": "var(--card-foreground-muted)",
        // Organic lime-olive-forest scale mapped cleanly to AnnYojak's utilities
        forest: {
          950: "#0d1607",
          900: "#171717",
          800: "#2a3a1a",
          700: "#49691c",
          100: "#e8f5c8",
          50: "#f3f9e4",
        },
        leaf: {
          600: "#5d8c18",
          500: "#84bd26",
          400: "#a8d946",
        },
        urgency: {
          amber: "#d97706",
          orange: "#ea580c",
          red: "#b91c1c",
        },
      },
      fontFamily: {
        sans: [
          "Geist",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        mono: [
          "Geist Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
        serif: [
          "ui-serif",
          "Georgia",
          "Cambria",
          "Times New Roman",
          "Times",
          "serif",
        ],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(10, 10, 10, 0.04), 0 4px 16px rgba(10, 10, 10, 0.04)",
        notch: "0 20px 50px -12px rgba(0, 0, 0, 0.18)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "ring-progress": {
          "0%": { strokeDashoffset: "176" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "ring-progress": "ring-progress 5.5s linear forwards",
      },
    },
  },
  plugins: [],
};
