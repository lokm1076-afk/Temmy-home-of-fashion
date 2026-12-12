/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--c-primary) / <alpha-value>)",
        blush: "rgb(var(--c-accent) / <alpha-value>)",
        sand: "rgb(var(--c-bg) / <alpha-value>)",
        card: "rgb(var(--c-surface) / <alpha-value>)",
      },
      fontFamily: {
        display: ['"Playfair Display"', "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
