/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Dark mode surfaces
        surface: {
          950: '#060a12',
          900: '#0a0f1e',
          800: '#0d1526',
          700: '#111c30',
          600: '#162238',
          500: '#1e2d47',
        },
        // Brand blue
        brand: {
          50:  '#e8f4ff',
          100: '#d0e9ff',
          200: '#a8d4ff',
          300: '#70b8ff',
          400: '#3a9bff',
          500: '#1a7fff',
          600: '#0062e6',
          700: '#004dc4',
          800: '#003da0',
          900: '#002d7a',
        },
        // Cyan accent
        cyan: {
          400: '#00d4ff',
          500: '#00bfed',
        },
        // Severity
        critical: '#ef4444',
        high:     '#f97316',
        medium:   '#f59e0b',
        low:      '#06b6d4',
        info:     '#64748b',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'login-gradient': 'radial-gradient(ellipse at 20% 80%, #0a2a6e 0%, #060a12 50%, #0a1540 100%)',
        'globe-glow': 'radial-gradient(ellipse at center, rgba(0,180,255,0.15) 0%, transparent 70%)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 212, 255, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 212, 255, 0.6)' },
        }
      }
    },
  },
  plugins: [],
}
