import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const buildTag = process.env.BUILD_TAG || `r${Date.now()}`

function copyHostingFiles() {
  let rootDir = process.cwd()
  let outDir = path.resolve(rootDir, 'dist')

  return {
    name: 'copy-hosting-files',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root
      outDir = path.resolve(config.root, config.build.outDir)
    },
    writeBundle() {
      const htaccessSource = path.resolve(rootDir, 'public', '.htaccess')
      const headersSource = path.resolve(rootDir, 'public', '_headers')

      if (fs.existsSync(htaccessSource)) {
        fs.copyFileSync(htaccessSource, path.resolve(outDir, '.htaccess'))
      }

      if (fs.existsSync(headersSource)) {
        fs.copyFileSync(headersSource, path.resolve(outDir, '_headers'))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: false,
    target: 'es2020',
    rollupOptions: {
      output: {
        assetFileNames: `assets/[name]-${buildTag}-[hash][extname]`,
        chunkFileNames: `assets/[name]-${buildTag}-[hash].js`,
        entryFileNames: `assets/[name]-${buildTag}-[hash].js`,
      },
    },
  },
  plugins: [
    react(),
    copyHostingFiles(),

    /* ─── Requirement B: Cross-Origin Isolation for SharedArrayBuffer ───
     *  Stockfish 18 WASM requires SharedArrayBuffer for multi-threading.
     *  Headers applied to BOTH dev and preview servers.
     *  Using 'credentialless' so cross-origin API fetches still work. */
    {
      name: 'cross-origin-isolation',
      configureServer(server) {
        server.middlewares.use((_req, res, next) => {
          res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless')
          res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
          next()
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use((_req, res, next) => {
          res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless')
          res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
          next()
        })
      },
    },
  ],
})
