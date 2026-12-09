/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans KR"', 'system-ui', 'sans-serif'],
        serif: ['"Gowun Batang"', 'serif'],
        mono: ['"Nanum Gothic Coding"', 'monospace'],
      },
      colors: {
        midnight: {
          950: '#04080a',
          900: '#071115',
          800: '#0b1a1f',
          700: '#10262c',
          600: '#16343b',
        },
        fluor: {
          400: '#5ff2d0',
          500: '#2ed9b4',
          600: '#17a98c',
        },
      },
      boxShadow: {
        fluor: '0 0 24px -4px rgba(95, 242, 208, 0.45)',
        'fluor-sm': '0 0 12px -2px rgba(95, 242, 208, 0.35)',
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1' },
          '6%': { opacity: '0.55' },
          '7%': { opacity: '1' },
          '42%': { opacity: '0.82' },
          '43%': { opacity: '1' },
          '67%': { opacity: '0.4' },
          '68%': { opacity: '1' },
          '91%': { opacity: '0.72' },
          '92%': { opacity: '1' },
        },
        'flicker-slow': {
          '0%, 100%': { opacity: '0.9' },
          '50%': { opacity: '0.45' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        'pulse-slow': {
          '0%, 100%': { opacity: '0.25' },
          '50%': { opacity: '0.6' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '15%': { transform: 'translateX(-6px) rotate(-1deg)' },
          '30%': { transform: 'translateX(5px) rotate(1deg)' },
          '45%': { transform: 'translateX(-4px)' },
          '60%': { transform: 'translateX(3px)' },
          '80%': { transform: 'translateX(-2px)' },
        },
        'dice-tumble': {
          '0%': { transform: 'rotate(0deg) scale(0.85)' },
          '35%': { transform: 'rotate(200deg) scale(1.12)' },
          '70%': { transform: 'rotate(340deg) scale(0.95)' },
          '100%': { transform: 'rotate(360deg) scale(1)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fog-drift': {
          '0%, 100%': { transform: 'translateX(-4%)' },
          '50%': { transform: 'translateX(4%)' },
        },
        'blink-slow': {
          '0%, 92%, 100%': { opacity: '1' },
          '94%': { opacity: '0.15' },
          '96%': { opacity: '1' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        flicker: 'flicker 8s infinite',
        'flicker-slow': 'flicker-slow 4s ease-in-out infinite',
        scan: 'scan 9s linear infinite',
        'pulse-slow': 'pulse-slow 6s ease-in-out infinite',
        shake: 'shake 0.45s ease-in-out',
        'dice-tumble': 'dice-tumble 0.6s linear infinite',
        'fade-up': 'fade-up 0.5s ease-out both',
        'fade-in': 'fade-in 0.6s ease-out both',
        'fog-drift': 'fog-drift 18s ease-in-out infinite',
        'blink-slow': 'blink-slow 7s infinite',
        'slide-in': 'slide-in 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
