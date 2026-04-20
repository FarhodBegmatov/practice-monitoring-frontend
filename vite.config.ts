import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // face-api.js expects 'fs' in some environments, but we're in the browser
      fs: fileURLToPath(new URL('./src/mock-fs.js', import.meta.url)), 
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('face-api.js')) {
              return 'face-api';
            }
            if (id.includes('leaflet')) {
              return 'leaflet';
            }
            if (id.includes('lucide-react')) {
               return 'icons';
            }
            return 'vendor';
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})