import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          echarts: ['echarts', 'echarts-for-react', 'echarts-liquidfill'],
          motion: ['framer-motion', 'gsap'],
        },
      },
    },
  },
})
