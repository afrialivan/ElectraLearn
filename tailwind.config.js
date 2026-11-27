/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#06152E',
          900: '#0B1F3A',
          800: '#102A54',
          700: '#173B6E',
          600: '#1E4E8C',
        },
        brand: {
          50: '#EFF8FF',
          100: '#DBEFFE',
          200: '#B9E2FE',
          300: '#7CCBFC',
          400: '#38A8F6',
          500: '#1685E8',
          600: '#0A69C4',
          700: '#0B539E',
        },
        aksen: '#22D3EE',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(11, 31, 58, 0.18)',
        glow: '0 0 0 4px rgba(34, 211, 238, 0.14)',
      },
      backgroundImage: {
        'hero-grid':
          'linear-gradient(rgba(56,168,246,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(56,168,246,0.09) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
}
