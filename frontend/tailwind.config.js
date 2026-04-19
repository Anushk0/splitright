/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6c63ff',
          hover: '#5a52e0',
        },
        surface: '#1a1d27',
        surface2: '#22263a',
        bg: '#0f1117',
      }
    },
  },
  plugins: [],
}
