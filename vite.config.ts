import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // SECURITY: No source maps — zero readable code in F12 DevTools
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        // Hash-only filenames — no recognizable structure in browser
        chunkFileNames: 'assets/[hash].js',
        entryFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash].[ext]',
      },
    },
  },
  esbuild: {
    // SECURITY: Strip all console logs, warnings, errors, and debuggers from production bundle
    drop: ['console', 'debugger'],
    legalComments: 'none',
  },
})
