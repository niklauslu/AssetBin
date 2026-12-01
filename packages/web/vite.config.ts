import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5183,
    proxy: {
      '/api': { target: 'http://127.0.0.1:23580', changeOrigin: true },
    },
  },
})
