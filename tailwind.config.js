/** @type {import('tailwindcss').Config} */
export default {
  // Colours, type and components live in src/index.css as the mobile app's design tokens. Tailwind supplies the reset and utilities.
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
