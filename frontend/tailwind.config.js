/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
      colors: {
        // Lux UI design system colors
        'lux-blue': '#006FE6',
        'lux-blue-mid': '#0055B3',
        'lux-indigo': '#5856D6',
        'lux-green': '#30D158',
        'lux-orange': '#FF9F0A',
        'lux-red': '#FF3B30',
        'lux-pink': '#FF2D55',
        'lux-teal': '#32ADE6',
      },
      borderRadius: {
        'xs': '6px',
        'sm': '10px',
        'md': '14px',
        'lg': '20px',
        'xl': '28px',
        'pill': '9999px',
      },
      boxShadow: {
        'xs': '0 1px 2px rgba(0,0,0,0.07)',
        'sm': '0 2px 8px rgba(0,0,0,0.08), 0 0 0 0.5px rgba(0,0,0,0.06)',
        'md': '0 4px 16px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.07)',
        'lg': '0 12px 40px rgba(0,0,0,0.13), 0 0 0 0.5px rgba(0,0,0,0.06)',
        'sheet': '0 -2px 20px rgba(0,0,0,0.12)',
      },
      animation: {
        'shimmer': 'shimmer 1.4s infinite',
        'spin-slow': 'spin 0.7s linear infinite',
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-in': 'slideIn 0.25s cubic-bezier(0.25,0.1,0.25,1)',
      },
      keyframes: {
        shimmer: {
          'to': { 'background-position': '-200% 0' }
        },
        fadeIn: {
          'from': { opacity: '0', transform: 'translateY(10px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          'from': { transform: 'translateY(8px)', opacity: '0' },
          'to': { transform: 'translateY(0)', opacity: '1' },
        },
        slideIn: {
          'from': { transform: 'translateX(-6px)', opacity: '0' },
          'to': { transform: 'translateX(0)', opacity: '1' },
        },
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34,1.56,0.64,1)',
        'smooth': 'cubic-bezier(0.25,0.1,0.25,1)',
        'out': 'cubic-bezier(0.0,0.0,0.2,1)',
      },
    },
  },
  plugins: [],
}
