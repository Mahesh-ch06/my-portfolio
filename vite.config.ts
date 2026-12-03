import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Production builds go through scripts/build.mjs, which builds the client,
// builds a server bundle, and prerenders every route to static HTML.
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  define: {
    'import.meta.env.VITE_VERCEL_ANALYTICS': JSON.stringify(process.env.VERCEL === '1'),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    rollupOptions: isSsrBuild
      ? {}
      : {
          output: {
            manualChunks: { vendor: ['react', 'react-dom'] },
            chunkFileNames: 'chunks/[name]-[hash].js',
            entryFileNames: 'entry/[name]-[hash].js',
            assetFileNames: 'assets/[name]-[hash].[ext]',
          },
        },
  },
  server: { port: 3000 },
  preview: { port: 4173 },
}))
