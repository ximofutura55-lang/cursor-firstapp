/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Modern palette inspired by Whop-style dashboards
        background: {
          DEFAULT: '#0B0B10',
          foreground: '#0F1115',
        },
        primary: {
          DEFAULT: '#7C3AED',
          foreground: '#FFFFFF',
          50: '#F3E8FF',
          100: '#E9D5FF',
          200: '#D8B4FE',
          300: '#C084FC',
          400: '#A855F7',
          500: '#9333EA',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        secondary: {
          DEFAULT: '#1F2937',
          foreground: '#E5E7EB',
        },
        accent: {
          DEFAULT: '#06B6D4',
          foreground: '#0B0B10',
        },
        success: {
          DEFAULT: '#10B981',
          foreground: '#052E2B',
        },
        warning: {
          DEFAULT: '#F59E0B',
          foreground: '#0B0B10',
        },
        danger: {
          DEFAULT: '#EF4444',
          foreground: '#FFF1F2',
        },
        muted: {
          DEFAULT: '#9CA3AF',
          foreground: '#111827',
        },
        border: '#1F2430',
        card: {
          DEFAULT: '#111317',
          foreground: '#E5E7EB',
        },
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(0,0,0,0.06), 0 1px 3px 0 rgba(0,0,0,0.1)',
        glow: '0 0 0 2px rgba(124,58,237,0.2), 0 10px 25px -10px rgba(124,58,237,0.45)',
      },
      borderRadius: {
        xl: '1rem',
      },
    },
  },
  plugins: [],
};
