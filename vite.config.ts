import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps asset paths relative so the build works on GitHub Pages
// (served from /React101/) as well as on any other static host.
export default defineConfig({
  base: './',
  plugins: [react()],
});
