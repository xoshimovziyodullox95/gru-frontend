import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  // Veb: /biznes/ (Render). Telefon ilovasi: ildiz (Capacitor)
  base: mode === 'android' ? '/' : '/biznes/',
  plugins: [react()],
  server: {
    port: 5180,
    host: true,
    proxy: { '/api': 'http://localhost:5055' },
  },
}));
