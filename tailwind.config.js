/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="espresso"]'],
  theme: {
    extend: {
      colors: {
        ivory: 'var(--bg-canvas)',
        cream: 'var(--bg-surface-alt)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        charcoal: 'var(--text-primary)',
        espresso: 'var(--accent-espresso)',
        olive: 'var(--accent-olive)',
        'warm-grey': 'var(--text-muted)',
        subtle: 'var(--text-subtle)',
        hairline: 'var(--border-hairline)',
        'border-strong': 'var(--border-strong)',
        brass: 'var(--accent-brass)',
        terracotta: 'var(--accent-terracotta)',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        editorial: '0 10px 30px -18px rgba(36, 35, 33, 0.22), 0 2px 8px -2px rgba(36, 35, 33, 0.06)',
        'editorial-lg': '0 24px 60px -24px rgba(36, 35, 33, 0.28), 0 4px 16px -4px rgba(36, 35, 33, 0.08)',
        card: '0 1px 2px rgba(36, 35, 33, 0.04), 0 8px 24px -16px rgba(36, 35, 33, 0.14)',
        inset: 'inset 0 1px 2px rgba(36, 35, 33, 0.05)',
      },
      borderRadius: {
        editorial: '2px',
      },
    },
  },
  plugins: [],
};
