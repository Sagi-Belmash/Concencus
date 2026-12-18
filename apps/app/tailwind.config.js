// Placeholder tokens until D1 ships the preset from packages/ui. Keep these names stable.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#FFFFFF',
        surface: '#F6F7F9',
        fg: '#0F172A',
        muted: '#64748B',
        border: '#E2E8F0',
        primary: '#4F46E5',
        onPrimary: '#FFFFFF',
        sideA: '#2563EB',
        sideAMuted: '#DBEAFE',
        sideB: '#EA580C',
        sideBMuted: '#FFEDD5',
        danger: '#DC2626',
        success: '#16A34A',
      },
    },
  },
};
