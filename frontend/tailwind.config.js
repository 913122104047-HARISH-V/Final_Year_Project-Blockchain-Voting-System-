/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['"Instrument Sans"', 'sans-serif'],
        serif:   ['"DM Serif Display"', 'serif'],
        mono:    ['"DM Mono"', 'monospace'],
      },
      colors: {
        accent:  '#1a56db',
        success: '#057a55',
        danger:  '#c81e1e',
        warning: '#b45309',
      },
    },
  },
  plugins: [],
}
