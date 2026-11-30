/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Text Management: bright green, dark green, mint
        ink: { DEFAULT: '#0E2611', 2: '#14341A', 3: '#1C4422' },
        brand: { DEFAULT: '#53B749', 2: '#45A23C', soft: '#E7F7EA', deep: '#34722C', deeper: '#24561F' },
        mint: { DEFAULT: '#E7F7EA', 2: '#F3FBF4' },
        lime: { DEFAULT: '#9BE07A' },
      },
      boxShadow: { glow: '0 18px 40px -14px rgba(83,183,73,.55)', soft: '0 1px 2px rgba(16,40,18,.04), 0 12px 32px -16px rgba(16,40,18,.18)' },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        pop: { '0%': { transform: 'scale(.6)', opacity: '0' }, '70%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        float: { '0%,100%': { transform: 'translateY(0) rotate(-2deg)' }, '50%': { transform: 'translateY(-10px) rotate(-1deg)' } },
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
      },
      animation: {
        rise: 'rise .5s cubic-bezier(.2,.8,.2,1) both',
        pop: 'pop .45s cubic-bezier(.2,.8,.2,1) both',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
