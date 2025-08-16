/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        // 主色调
        cream: '#FEFEFE',
        'mist-purple': '#E6E0F8',
        'light-blue': '#E3F2FD',
        // 辅助色
        'soft-pink': '#F8E6E0',
        'mint-green': '#E0F8E6',
        // 情绪颜色
        emotion: {
          happy: '#FFE4E1',
          sad: '#E6E0F8',
          anxious: '#FFE4B5',
          calm: '#E0F8E6',
          angry: '#FFB6C1',
          excited: '#E3F2FD',
          tired: '#F0F0F0',
          grateful: '#F8E6E0'
        }
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem'
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.08)',
        'jelly': '0 8px 32px rgba(0, 0, 0, 0.12)',
        'glow': '0 0 20px rgba(230, 224, 248, 0.6)'
      },
      animation: {
        'pulse-soft': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-soft': 'bounce 2s infinite',
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' }
        }
      }
    },
  },
  plugins: [],
};
