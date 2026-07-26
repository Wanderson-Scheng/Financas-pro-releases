/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        surface: {
          0: 'var(--bg-0)',
          1: 'var(--bg-1)',
          2: 'var(--bg-2)',
          3: 'var(--bg-3)',
          hover: 'var(--bg-hover)'
        },
        border: {
          DEFAULT: 'var(--border)',
          light: 'var(--border-light)'
        },
        brand: {
          blue: 'var(--blue)',
          cyan: 'var(--cyan)',
          emerald: 'var(--emerald)',
          amber: 'var(--amber)',
          red: 'var(--red)',
          purple: 'var(--purple)'
        },
        txt: {
          0: 'var(--text-0)',
          1: 'var(--text-1)',
          2: 'var(--text-2)',
          3: 'var(--text-3)'
        }
      },
      fontFamily: {
        display: ['SF Pro Display', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'system-ui', 'sans-serif'],
        body: ['SF Pro Text', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['SF Mono', 'Fira Code', 'JetBrains Mono', 'Cascadia Code', 'Menlo', 'Consolas', 'monospace']
      }
    }
  },
  plugins: []
}
