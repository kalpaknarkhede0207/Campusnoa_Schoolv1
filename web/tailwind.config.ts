import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['var(--font-montserrat)', 'Montserrat', 'var(--font-inter)', 'sans-serif'],
      },
      colors: {
        navy: '#0B2545',
        teal: '#00735F',
        action: '#0A66C2',
        amberWarn: '#9A4B00',
        mutedText: '#52627A',
        pageBg: '#F2F6F9',
        successTint: '#DDF2ED',
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          600: '#0A66C2',
          700: '#0A66C2',
          800: '#0B2545',
          900: '#0B2545',
        },
      },
      borderRadius: {
        card: '14px',
        btn: '10px',
      },
    },
  },
  plugins: [],
};

export default config;
