import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'assets/gt4-mode-map.png'],
      manifest: {
        name: 'GT4 Spec II Nuzlocke Manager',
        short_name: 'GT4 Nuzlocke',
        description: 'Offline-first manager for a Gran Turismo 4 Spec II v1.10 Nuzlocke challenge with Randomizer and Race Engineer.',
        lang: 'en',
        theme_color: '#101826',
        background_color: '#0b101b',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          {
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}'],
        runtimeCaching: [],
      },
    }),
  ],
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
} as never);
