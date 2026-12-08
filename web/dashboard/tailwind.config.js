/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,jsx,mjs}",
    "./components/**/*.{js,jsx,mjs}",
    "./app/**/*.{js,jsx,mjs}",
    "./src/**/*.{js,jsx,mjs}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      // Familles réservées à la landing publique (chargées via next/font dans
      // src/app/page.js). Ne pas toucher `sans` : cela repeindrait tout le dashboard.
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        grotesk: [
          'var(--font-grotesk)',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // Ombres franches (les valeurs par défaut de Tailwind sont presque invisibles sur fond clair).
      boxShadow: {
        sm: "0 1px 2px 0 rgb(15 23 42 / 0.10), 0 1px 3px 0 rgb(15 23 42 / 0.08)",
        DEFAULT: "0 2px 4px -1px rgb(15 23 42 / 0.12), 0 2px 6px -1px rgb(15 23 42 / 0.10)",
        md: "0 4px 10px -2px rgb(15 23 42 / 0.14), 0 3px 6px -3px rgb(15 23 42 / 0.12)",
        lg: "0 10px 24px -6px rgb(15 23 42 / 0.20), 0 4px 10px -4px rgb(15 23 42 / 0.14)",
        xl: "0 20px 40px -10px rgb(15 23 42 / 0.26), 0 8px 16px -8px rgb(15 23 42 / 0.16)",
        "2xl": "0 28px 56px -12px rgb(15 23 42 / 0.34)",
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "slide-up": "slide-up 0.3s ease-out",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
}
