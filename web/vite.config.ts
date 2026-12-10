import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Libraries in chunks of their own: the app chunk stays small and a library chunk is cached across releases
        codeSplitting: {
          groups: [
            { name: 'react-aria', test: /node_modules[/](react-aria|@react-aria|@react-stately|@react-types|@internationalized)/ },
            { name: 'react-vendor', test: /node_modules[/](react|react-dom|react-router|scheduler|@tanstack)[/]/ },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Same origin as in Docker (nginx): /api goes to the server, so there is no CORS
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
