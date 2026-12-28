import type { Config } from 'tailwindcss';

// Every colour is a CSS variable from globals.css, so light, dark and the
// language sticker tones all switch without touching a component.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/components/**/*.{ts,tsx}', './src/app/**/*.{ts,tsx}', './src/lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: v('ground'),
        panel: v('panel'),
        raised: v('raised'),
        line: v('line'),
        ink: v('ink'),
        mute: v('mute'),
        accent: v('accent'),
        'on-accent': v('on-accent'),
        good: v('good'),
        bad: v('bad'),
        warn: v('warn'),
        hair: v('hair'),
        page: v('page'),
        stage: v('stage'),
        tomato: v('tomato'),
        butter: v('butter'),
        cobalt: v('cobalt'),
        paper: v('paper'),
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        hand: ['var(--font-hand)', 'cursive'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
