import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Knižnica marked má v reťazci znak U+FFFD. Niektoré hostingy ho berú ako chybné kódovanie, preto ho zapíšeme ako \uFFFD.
const escapeFffd: Plugin = { name: 'escape-fffd', enforce: 'post', generateBundle: { order: 'post', handler(_, b) { for (const f of Object.values(b)) if (f.type === 'asset' && f.fileName.endsWith('.html')) f.source = String(f.source).replaceAll('\uFFFD', '\\uFFFD') } } }

// `--mode single` vyrobí jediný samostatný HTML súbor (dist-single/index.html).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile(), escapeFffd] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 2000 },
}))
