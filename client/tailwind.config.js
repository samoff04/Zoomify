export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Instrument Serif', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          50: '#FCFBF8',
          100: '#F6F3EC',
          200: '#EDE9DF',
          300: '#DFD9CB',
          400: '#BDB6A4',
        },
        ink: {
          950: '#0D0D0B',
          900: '#161614',
          800: '#20201D',
          700: '#2C2C28',
          600: '#3D3D37',
          500: '#5A5A52',
          400: '#7C7C73',
          300: '#A3A39A',
        },
        ember: {
          300: '#FF9A74',
          400: '#FF7A4D',
          500: '#F2521F',
          600: '#D6411A',
        },
        moss: {
          400: '#4FA37C',
          500: '#2F7D5B',
        },
      },
      boxShadow: {
        soft: '0 1px 0 rgba(22,22,20,0.04), 0 12px 32px -16px rgba(22,22,20,0.18)',
        lift: '0 2px 0 rgba(22,22,20,0.04), 0 28px 64px -24px rgba(22,22,20,0.35)',
        dark: '0 30px 80px -30px rgba(0,0,0,0.8)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
        'drift': 'drift 14s ease-in-out infinite',
        'caret': 'caret 1s steps(1) infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        pulseSoft: {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
        drift: {
          '0%,100%': { transform: 'translate3d(0,0,0)' },
          '50%': { transform: 'translate3d(0,-10px,0)' },
        },
        caret: {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
