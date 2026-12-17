/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        navy: {
          950: '#070B19',
          900: '#0B1126',
          800: '#121A38',
          700: '#1B254D'
        },
        royal: {
          500: '#7C3AED',
          600: '#6D28D9',
          700: '#5B21B6'
        },
        softblue: {
          400: '#60A5FA',
          500: '#3B82F6'
        }
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(124, 58, 237, 0.35)'
      }
    }
  },
  plugins: []
};
