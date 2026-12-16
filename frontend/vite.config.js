import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  resolve: {
    // Alias gaya shadcn: import dari '@/components/ui/...'
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: {
    // Izinkan akses lewat tunnel ngrok (subdomain acak berganti tiap sesi)
    allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app'],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: true,
      },
      manifest: {
        name: 'Hidji Coffee & Matcha',
        short_name: 'Hidji',
        description: 'Sistem Manajemen Persediaan & POS Hidji Coffee and Matcha',
        theme_color: '#2B211C',
        background_color: '#FBF9F5',
        display: 'standalone',
        icons: [
          {
            src: '/icons/hidji-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/icons/hidji-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
          {
            src: '/logo-hidji.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
});
