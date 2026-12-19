/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        paper: '#f5f4ef',
        ink: '#182b32',
        muted: '#52646b',
        line: '#d9dfda',
        teal: '#126b60',
        mint: '#b7e5d2',
        panel: '#20363d',
        surface: '#ffffff',
        workspace: '#e8ede8',
      },
      fontFamily: {
        sans: ['IBM Plex Sans Variable', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: [
          'IBM Plex Sans Condensed',
          'IBM Plex Sans Variable',
          'Segoe UI',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
