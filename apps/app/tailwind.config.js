// Design tokens (v3). Colours live in ./global.css as CSS variables so one class
// on the root swaps the whole palette; this file maps them onto class names and
// adds the scales that are not colours. Every length is in px on purpose: the
// default rem unit differs between web (16) and native (14) and the two must match.

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',

  theme: {
    // 1 step = 4px. Halves cover the odd sizes the design uses (2, 6, 10, 14).
    // The 0 step matters: without it no `top-0`, `start-0` or `p-0` class exists.
    spacing: Object.fromEntries(
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, ...Array.from({ length: 93 }, (_, i) => i + 4)].map(
        (n) => [n, `${n * 4}px`],
      ),
    ),
    borderRadius: {
      none: '0px',
      sm: '6px',
      DEFAULT: '8px',
      md: '10px',
      lg: '12px',
      xl: '14px',
      '2xl': '16px',
      '3xl': '18px',
      '4xl': '22px',
      full: '9999px',
    },
    maxWidth: {
      shell: '1600px',
      page: '1140px',
      debate: '980px',
      form: '720px',
      sheet: '440px',
      search: '1140px',
    },

    extend: {
      // Semantic names on the left, the prototype's variables on the right.
      colors: {
        ground: 'var(--ground)',
        card: 'var(--card)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        border: 'var(--border)',
        avatar: 'var(--avatar)',
        ink: 'var(--text)',
        ink2: 'var(--text2)',
        ink3: 'var(--text3)',
        solid: 'var(--solid)',
        onSolid: 'var(--onSolid)',
        sideA: 'var(--sideA)',
        onA: 'var(--onA)',
        sideB: 'var(--sideB)',
        onB: 'var(--onB)',
        sideBEdge: 'var(--sideBEdge)',
        washA: 'var(--washA)',
        washB: 'var(--washB)',
        onWash: 'var(--onWash)',
        greyed: 'var(--greyed)',
        onGreyed: 'var(--onGreyed)',
        glowA: 'var(--glowA)',
        glowB: 'var(--glowB)',
        tintA: 'var(--tintA)',
        tintB: 'var(--tintB)',
        cardTintA: 'var(--cardTintA)',
        cardTintB: 'var(--cardTintB)',
        flame: 'var(--flame)',
        ok: 'var(--ok)',
        danger: 'var(--danger)',
        picA: 'var(--picA)',
        picB: 'var(--picB)',
        picInk: 'var(--picInk)',
        scrim: 'var(--scrim)',
        shimmer: 'var(--shimmer)',
        dangerTint: 'var(--dangerTint)',
        dangerTint2: 'var(--dangerTint2)',
        dangerRing: 'var(--dangerRing)',
        dangerEdge: 'var(--dangerEdge)',
      },

      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },

      // Sizes are the design's own (px), each with a line height that suits it.
      fontSize: {
        9: ['9px', '12px'],
        10: ['10px', '13px'],
        11: ['11px', '14px'],
        12: ['12px', '16px'],
        13: ['13px', '19px'],
        14: ['14px', '22px'],
        15: ['15px', '22px'],
        16: ['16px', '24px'],
        17: ['17px', '24px'],
        18: ['18px', '23px'],
        19: ['19px', '25px'],
        20: ['20px', '26px'],
        21: ['21px', '27px'],
        22: ['22px', '28px'],
        23: ['23px', '29px'],
        24: ['24px', '30px'],
        25: ['25px', '31px'],
        26: ['26px', '32px'],
        27: ['27px', '33px'],
        28: ['28px', '34px'],
        30: ['30px', '36px'],
        32: ['32px', '38px'],
        34: ['34px', '41px'],
        38: ['38px', '46px'],
      },

      boxShadow: {
        // The colours are fixed, not tokens: native shadows need a concrete colour.
        pop: '0 12px 28px -14px rgba(11, 14, 24, 0.35)',
        vote: '0 14px 30px -16px rgba(11, 14, 24, 0.35)',
        menu: '0 24px 60px -30px rgba(11, 14, 24, 0.35)',
        drawer: '0 24px 60px -24px rgba(11, 14, 24, 0.5)',
        sheet: '0 30px 70px -30px rgba(11, 14, 24, 0.5)',
        card: '0 16px 34px -18px rgba(11, 14, 24, 0.28)',
        bloom: '0 10px 26px -8px rgba(11, 14, 24, 0.40)',
      },
    },
  },

  plugins: [],
};
