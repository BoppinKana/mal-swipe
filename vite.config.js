import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, Vite serves the React app on :5173 and forwards API/OAuth calls to the Node server on :3000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'https://mal-swipe.netlify.app/',
      '/auth': 'https://mal-swipe.netlify.app/',
    },
  },
});
