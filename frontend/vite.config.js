import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The build goes straight into Spring Boot's static folder, so the jar serves the React app.
// `npm run dev` serves it on :5173 and forwards API calls to the backend on :8081.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../src/main/resources/static',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8081',
      '/uploads': 'http://localhost:8081',
    },
  },
});
