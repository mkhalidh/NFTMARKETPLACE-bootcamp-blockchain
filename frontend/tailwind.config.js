/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // THE FOUNDRY — machined-instrument palette.
        ink: {
          DEFAULT: '#0F1113', // ground
          800: '#16181C', // surface
          700: '#1C1F24', // raised surface
          600: '#22262C', // hover surface
        },
        hair: '#2A2E35', // hairline borders
        line: '#363B43', // stronger rule
        fg: {
          DEFAULT: '#ECEDEF', // primary text
          dim: '#9AA0AA', // secondary (cool-tinted, 4.5:1 on ink)
          faint: '#6B7079', // tertiary / disabled
        },
        molten: {
          DEFAULT: '#FF5A1F', // accent: live / minting / primary action
          600: '#E64E17',
          300: '#FF8255',
        },
        confirmed: '#3DD68C', // reserved: confirmed tx only
        danger: '#FF5D5D',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        // Confident display scale; tracking tightens as size grows.
        'mega': ['clamp(3rem, 7.5vw, 5.75rem)', { lineHeight: '0.95', letterSpacing: '-0.04em' }],
        'display': ['clamp(2.5rem, 5vw, 4rem)', { lineHeight: '1.0', letterSpacing: '-0.035em' }],
        'title': ['clamp(1.75rem, 3vw, 2.5rem)', { lineHeight: '1.06', letterSpacing: '-0.03em' }],
        'heading': ['1.375rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
      },
      maxWidth: {
        measure: '68ch',
      },
      borderRadius: {
        plate: '14px',
      },
      boxShadow: {
        plate: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 12px 32px -12px rgba(0,0,0,0.6)',
        lift: '0 20px 48px -16px rgba(0,0,0,0.7)',
      },
      transitionTimingFunction: {
        // Exponential ease-out — the one motion curve, used everywhere.
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
