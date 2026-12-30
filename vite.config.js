import { defineConfig } from 'vite'

export default defineConfig({
  build:{target:'esnext'},
  server: {
    allowedHosts: ['finishing-suggesting-off-cleveland.trycloudflare.com'],
  },
})
