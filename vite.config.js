import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'cross-origin-isolation',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // 'credentialless' allows cross-origin fetches (Lichess, Chess.com, HuggingFace APIs)
          // without requiring those servers to send CORP headers, while still enabling SharedArrayBuffer.
          res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless')
          res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
          next()
        })
      },
    },
  ],
})
