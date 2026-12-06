import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Same origin as in Docker (nginx): /api goes to the server, so there is no CORS
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
