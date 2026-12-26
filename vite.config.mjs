import { defineConfig } from 'vite'
import { compactGeography } from './scripts/footprints.mjs'

export default defineConfig({
  base: './',
  plugins:[compactGeography()],
  server:{watch:{ignored:['**/docs/**','**/.work/**','**/tests/**']}},
  build: {
    target: 'es2022',
    modulePreload: false,
    // Keep the renderer in a cacheable chunk separate from game code.
    rollupOptions: { output: { manualChunks: { engine: ['three'], geography: ['./src/geo/buildings.json','./src/geo/streets.json','./src/geo/water.json','./src/geo/cover.json'] } } },
    chunkSizeWarningLimit: 2200,
  },
})
