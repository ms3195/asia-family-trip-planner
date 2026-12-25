/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        cream: '#FAF7F2',
        sand: '#E8E0D5',
        ink: '#1C242B',
        slate: '#5B6770',
        terracotta: '#C85A32',
        'terracotta-dark': '#A84825',
        jade: '#2F6F5E',
        'jade-light': '#E9F3F0',
        amber: '#B87D14',
        'amber-light': '#FDF5E6',
      },
    },
  },
  plugins: [],
};
