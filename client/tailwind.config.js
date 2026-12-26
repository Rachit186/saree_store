/** Design tokens + animations, defined once so every component stays consistent. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1B2433', silk: '#FAF9F7', blush: '#F8E9EC', kumkum: '#A81F3D',
        maroon: '#5E1028', zari: '#B8893B', gold: '#E8C77A', peacock: '#0F5C5C',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(28px)' }, '100%': { opacity: 1, transform: 'none' } },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        pop: { '0%': { transform: 'scale(.92)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(168,31,61,.45)' }, '100%': { boxShadow: '0 0 0 16px rgba(168,31,61,0)' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        dot: { '0%,80%,100%': { transform: 'scale(.6)', opacity: .4 }, '40%': { transform: 'scale(1)', opacity: 1 } },
      },
      animation: {
        'fade-up': 'fadeUp .8s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fadeIn .6s ease both',
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        marquee: 'marquee 38s linear infinite',
        pop: 'pop .25s ease-out both',
        'pulse-ring': 'pulseRing 2s infinite',
        shimmer: 'shimmer 1.4s linear infinite',
        dot: 'dot 1.2s infinite ease-in-out both',
      },
    },
  },
};
