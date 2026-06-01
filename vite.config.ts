import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load all env vars (no prefix) so server-side keys like NVIDIA_API_KEY are visible here
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        // Browser calls /api/llm/* -> Vite forwards to NVIDIA with Authorization injected.
        // The key never reaches the client bundle.
        '/api/llm': {
          target: 'https://integrate.api.nvidia.com/v1',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api\/llm/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Authorization', `Bearer ${env.NVIDIA_API_KEY ?? ''}`)
            })
          },
        },
      },
    },
  }
})
