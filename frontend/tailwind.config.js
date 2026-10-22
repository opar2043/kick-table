/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: '#FFFFFF',
        surface: '#F7FAF8',
        border: '#E5EDE8',
        primary: {
          DEFAULT: '#16A34A',
          dark: '#15803D',
          tint: '#DCFCE7',
          light: '#F0FDF4'
        },
        text: {
          primary: '#0F172A',
          secondary: '#64748B'
        },
        gold: {
          DEFAULT: '#F59E0B',
          light: '#FEF3C7'
        },
        danger: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2'
        }
      }
    }
  },
  plugins: []
};
