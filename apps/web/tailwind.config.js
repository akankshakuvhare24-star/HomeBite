/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#f0f4f8",
          100: "#d9e3ed",
          200: "#b5c9db",
          300: "#86a6c4",
          400: "#517fa9", // Lighter Navy for text/highlights
          500: "#1d4b73", // Primary Navy for buttons/fills
          600: "#173c5d",
          700: "#12304b",
          800: "#0e2539",
          900: "#091724",
          navy: "#1d4b73", // Brand Navy
          orange: "#e96e26", // Brand Orange (fallback)
          amber: "#f5af3f", // Brand Amber
          cream: "#faf8f2", // Brand Cream
        },
        navy: {
          50: "#f0f4f8",
          100: "#d9e3ed",
          200: "#b5c9db",
          300: "#86a6c4",
          400: "#517fa9",
          500: "#1d4b73", // Primary Navy
          600: "#173c5d",
          700: "#12304b",
          800: "#0e2539",
          900: "#091724",
          950: "#050e16",
        },
        surface: {
          50: "#faf8f2",
          100: "#f3f0e8",
          200: "#e5decb",
          300: "#d2c5a7",
          800: "#14222f", // Deep Navy-tinted Surface
          900: "#0b151f", // Rich Navy-tinted Dark Surface
          950: "#050a0f", // Darkest Navy-black
        },
        emerald: {
          400: "#34d399",
          500: "#10b981",
          600: "#059669",
        },
      },
      backgroundImage: {
        "hero-gradient":
          "linear-gradient(135deg, #0b151f 0%, #14222f 50%, #050a0f 100%)",
        "card-gradient":
          "linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)",
        "brand-gradient": "linear-gradient(135deg, #517fa9 0%, #1d4b73 100%)",
        "trust-gradient": "linear-gradient(135deg, #10b981 0%, #059669 100%)",
      },
      boxShadow: {
        glow: "0 0 20px rgba(29,75,115,0.5)",
        "glow-sm": "0 0 10px rgba(29,75,115,0.3)",
        "card": "0 4px 24px rgba(0,0,0,0.4)",
        "card-hover": "0 8px 40px rgba(0,0,0,0.6)",
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease-out forwards",
        "slide-in": "slideIn 0.4s ease-out forwards",
        "pulse-slow": "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
        "spin-slow": "spin 8s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideIn: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};
