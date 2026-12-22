/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep midnight navy — the canvas for every cinematic moment.
        night: {
          DEFAULT: '#142B49',
          950: '#10253f',
          900: '#10253f',
          800: '#142B49',
          700: '#1c3957',
          600: '#304860',
          500: '#1E2C47',
          400: '#2E3F5E',
          300:'#52657c',200:'#d5e0ea',100:'#f0f5fa',50:'#f7f9fc',
        },
        // Champagne gold — prestige without glare. Never pure yellow.
        gold: {
          DEFAULT: '#C5A05B',
          700: '#086d65',
          600: '#087F75',
          500: '#C5A05B',
          400: '#D9C08E',
          300: '#E6D3AF',
          200: '#F0E4CC',
          100: '#F8F1E4',
        },
        cream: {
          DEFAULT: '#F7F9FC',
          50: '#FFFFFF',
          100: '#F7F9FC',
          200: '#eff4fa',
          300: '#E2E8F0',
          400: '#CBD5E1',
        },
        ink: {
          DEFAULT: '#111827',
          900: '#111827',
          700: '#334155',
          500: '#475569',
          400: '#52657c',
          300: '#64748B',
        },
        wine: '#7A2E3B',
      },
      fontFamily: {
        display:['Plus Jakarta Sans Variable','system-ui','sans-serif'],
        sans: ['Inter Variable', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        d1: ['clamp(2rem,4vw,3.25rem)', { lineHeight: '0.94', letterSpacing: '-0.025em' }],
        d2: ['clamp(1.75rem,3.2vw,2.6rem)', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        d3: ['clamp(1.4rem,2.6vw,2rem)', { lineHeight: '1.08', letterSpacing: '-0.015em' }],
        d4: ['clamp(1.1rem,2vw,1.4rem)', { lineHeight: '1.18', letterSpacing: '-0.01em' }],
      },
      letterSpacing: {
        overline: '0.09em',
        wide2: '0.055em',
      },
      maxWidth: {
        page: '1300px',
        prose2: '68ch',
      },
      boxShadow: {
        lift: '0 24px 60px -24px rgba(7, 12, 24, 0.35)',
        liftLg: '0 40px 90px -30px rgba(7, 12, 24, 0.45)',
        goldGlow: '0 0 0 1px rgba(201, 169, 106, 0.35), 0 20px 50px -20px rgba(201, 169, 106, 0.25)',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
        swift: 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      transitionDuration: { 700: '700ms', 900: '900ms', 1200: '1200ms', 1600: '1600ms' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        scrollHint: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '40%': { opacity: '1' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
      },
      animation: {
        marquee: 'marquee 48s linear infinite',
        shimmer: 'shimmer 7s linear infinite',
        floatY: 'floatY 7s ease-in-out infinite',
        scrollHint: 'scrollHint 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
