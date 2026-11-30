const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { bg: v('bg'), bg2: v('bg2'), card: v('card'), ink: v('ink'), ink2: v('ink2'), line: v('line'), accent: v('accent'), accentInk: v('accent-ink'), mostaza: '#E8B71A', cobalto: '#2B45D8', verde: '#1F6B45', lila: '#C9A7E8', rosa: '#F2A0A0', oro: '#F5C542' },
      fontFamily: { display: ['Archivo', 'system-ui', 'sans-serif'], mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'], serif: ['Newsreader', 'Georgia', 'serif'] },
    },
  },
};
