import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { launchImages } from './launchImages.ts';

export default defineConfig({
  // Relative URLs work at the domain root and under any GitHub Pages
  // repository path, so renaming the repository needs no change here.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    launchImages(),
    VitePWA({
      // An update waits until the user asks for it. Reloading by itself could
      // interrupt someone in the middle of a sentence.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Marginal Thoughts',
        short_name: 'Marginal',
        description: 'A quiet place to think and write.',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#F7F4ED',
        theme_color: '#F7F4ED',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png}'],
        // iOS fetches the one it needs when the app is added to the Home Screen.
        globIgnores: ['launch/**'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
