import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF4FA',
          100: '#DAE6F4',
          200: '#B8CFE8',
          300: '#89B0D9',
          400: '#5789C3',
          500: '#3B6EB0',
          600: '#2B5082',
          700: '#1E3A5F',
          800: '#172B4D',
          900: '#0F1E36',
          950: '#091324',
        },
        brass: {
          50: '#FBF6EC',
          100: '#F4E8CE',
          200: '#E8CF9C',
          300: '#DFBA74',
          400: '#D4A14E',
          500: '#C58A32',
          600: '#A66F20',
          700: '#855618',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Source Serif 4', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 30px -8px rgba(197, 138, 50, 0.25)',
        'brand-glow': '0 0 35px -10px rgba(59, 110, 176, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
