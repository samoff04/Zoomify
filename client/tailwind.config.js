/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#f0f0ff',
          100: '#e0e0fe',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          900: '#1e1b4b',
        },
        dark: {
          900: '#0a0f1e',
          800: '#0d1226',
          700: '#111827',
          600: '#1a2035',
          500: '#243050',
          400: '#2d3a5e',
        },
        glass: 'rgba(255,255,255,0.06)',
      },
      animation: {
        'pulse-ring':  'pulseRing 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'float-up':    'floatUp 2.5s ease-out forwards',
        'fade-in':     'fadeIn 0.3s ease-out',
        'slide-up':    'slideUp 0.4s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
        'glow':        'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        pulseRing: {
          '0%,100%': { transform: 'scale(1)',   opacity: '0.8' },
          '50%':     { transform: 'scale(1.08)', opacity: '0.4' },
        },
        floatUp: {
          '0%':   { transform: 'translateY(0) scale(1)',   opacity: '1' },
          '100%': { transform: 'translateY(-120px) scale(1.4)', opacity: '0' },
        },
        fadeIn:  { from: { opacity: '0' },                    to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideRight: { from: { opacity: '0', transform: 'translateX(-16px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        glow: {
          from: { boxShadow: '0 0 10px rgba(99,102,241,0.4)' },
          to:   { boxShadow: '0 0 24px rgba(99,102,241,0.9)' },
        },
      },
      backdropBlur: { xs: '2px' },
    },
  },
  plugins: [],
};