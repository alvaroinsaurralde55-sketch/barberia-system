/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f7f3f0',
          100: '#ece1d8',
          200: '#d9c4b1',
          300: '#c2a184',
          400: '#ab7f5e',
          500: '#966548',
          600: '#7c513a',
          700: '#634231',
          800: '#4e362a',
          900: '#3a2a21'
        }
      }
    }
  },
  plugins: []
};
