/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          bg: '#0a0a0f',
          card: '#12121a',
          border: '#1e1e2e',
          primary: '#00d4ff',
          secondary: '#ff00ff',
          accent: '#ff6b00',
          success: '#00ff88',
          danger: '#ff0044',
          warning: '#ffcc00',
          text: '#e0e0ff',
          muted: '#6060a0',
        },
      },
      fontFamily: {
        arcade: ['"Press Start 2P"', 'monospace'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 10px #00d4ff, 0 0 20px #00d4ff40',
        'neon-pink': '0 0 10px #ff00ff, 0 0 20px #ff00ff40',
        'neon-green': '0 0 10px #00ff88, 0 0 20px #00ff8840',
        'neon-red': '0 0 10px #ff0044, 0 0 20px #ff004440',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2s ease-in-out infinite',
        'flicker': 'flicker 3s linear infinite',
        'slide-in': 'slideIn 0.3s ease-out',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        flicker: {
          '0%, 95%, 100%': { opacity: '1' },
          '96%': { opacity: '0.8' },
          '97%': { opacity: '1' },
          '98%': { opacity: '0.6' },
          '99%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
}
