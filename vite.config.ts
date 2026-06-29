import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  resolve: {
    alias: {
      '@engine': resolve(__dirname, 'src'),
    },
  },
});
