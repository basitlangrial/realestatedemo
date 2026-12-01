import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import ssrPlugin from 'vite-ssr-components/plugin'

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: 'worker' } }),
    ssrPlugin({ hotReload: { ignore: ['./src/client.tsx'] } }),
    react(),
  ],
  server: { port: 8787, strictPort: true },
})
