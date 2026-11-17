import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Keep ethers (large) and gsap in their own chunks for better caching.
        manualChunks: {
          ethers: ['ethers'],
          gsap: ['gsap'],
        },
      },
    },
  },
})
