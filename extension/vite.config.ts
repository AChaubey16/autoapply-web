import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: path.resolve(__dirname, 'popup.html'),
        background: path.resolve(__dirname, 'src/background.ts'),
        'content-greenhouse': path.resolve(__dirname, 'src/content/greenhouse.ts'),
        'content-lever': path.resolve(__dirname, 'src/content/lever.ts'),
        'content-ashby': path.resolve(__dirname, 'src/content/ashby.ts'),
        'content-workday': path.resolve(__dirname, 'src/content/workday.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
