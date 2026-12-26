import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    license: { fileName: 'THIRD_PARTY.md' },
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) {
            return id.includes('three.core') ? 'geometry' : 'renderer'
          }
        },
      },
    },
  },
})
