/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        figma: {
          green: '#00A86B',
          greenHover: '#00935D',
          lightGreen: '#E6F7F0',
          dark: '#0F172A',
          gray: '#F8FAFC',
          border: '#E2E8F0',
        }
      },
    },
  },
  plugins: [],
}
