import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { courses } from './src/data/courseCatalog.js'
import {
  BRAND_DESCRIPTION,
  DEFAULT_IMAGE,
  HOMEPAGE_DESCRIPTION,
  HOMEPAGE_TITLE,
  SITE_NAME,
  SITE_URL,
  toAbsoluteUrl,
} from './src/seo/siteConfig.js'

const buildTag = process.env.BUILD_TAG || `r${Date.now()}`

const staticShellPages = [
  {
    path: '/',
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_DESCRIPTION,
  },
  {
    path: '/courses',
    title: 'Free Chess Opening Courses',
    description: "Study free interactive chess opening courses on the Italian Game, London System, Sicilian Defense, Queen's Gambit, Caro-Kann, and more with Chesskon.",
  },
  {
    path: '/analysis',
    title: 'Chess Game Analysis with Stockfish 18',
    description: 'Analyze chess games free in your browser with Stockfish 18, PGN import, and account lookup for Chess.com and Lichess on Chesskon.',
  },
  {
    path: '/puzzles',
    title: 'Daily Chess Puzzle',
    description: 'Solve the daily chess puzzle on Chesskon and sharpen your tactical vision with real positions and instant feedback.',
  },
  {
    path: '/practice',
    title: 'Chess Puzzle Practice',
    description: 'Practice free chess puzzles on Chesskon with unlimited attempts, fast board interaction, and tactical training.',
  },
  {
    path: '/puzzle-racer',
    title: 'Puzzle Racer',
    description: 'Race through chess puzzles on Chesskon with a live multiplayer format, a 90-second clock, and guest-friendly access.',
  },
  {
    path: '/donate',
    title: 'Support Chesskon',
    description: "Support Chesskon's mission to keep free chess opening training, Stockfish analysis, and puzzle practice available to everyone.",
  },
  {
    path: '/terms',
    title: 'Terms of Service',
    description: 'Read the Chesskon terms of service for the rules, responsibilities, and usage terms of the platform.',
  },
  {
    path: '/about',
    title: 'About Chesskon',
    description: 'Learn about Chesskon, our mission to keep chess training free, and the open-source projects that power the platform.',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'Read the Chesskon privacy policy to understand how data, local storage, and website usage are handled.',
  },
  {
    path: '/feedback',
    title: 'Contact Chesskon',
    description: 'Contact the Chesskon team to share bug reports, feature requests, feedback, or general questions about the platform.',
  },
]

const courseShellPages = courses.map((course) => ({
  path: course.to,
  title: `${course.title} Opening Trainer`,
  description: `Train the ${course.title} with interactive move-by-move repetition, opening ideas, and practical lines on Chesskon.`,
}))

const hasBrandName = (value = '') => /chess\s?kon/i.test(value)

const toMetaTitle = (title) => (
  hasBrandName(title) ? title : `${title} | ${SITE_NAME}`
)

const escapeHtml = (value = '') => (
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
)

const buildStructuredData = ({ title, description, pageUrl }) => JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: 'ChessKon',
      url: SITE_URL,
      description: BRAND_DESCRIPTION,
      logo: `${SITE_URL}/favicon.svg`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: 'ChessKon',
      url: SITE_URL,
      description: BRAND_DESCRIPTION,
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      inLanguage: 'en',
    },
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      name: title,
      url: pageUrl,
      description,
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#organization`,
      },
      primaryImageOfPage: DEFAULT_IMAGE,
      inLanguage: 'en',
    },
  ],
})

const replaceOrThrow = (html, pattern, replacement, label) => {
  if (!pattern.test(html)) {
    throw new Error(`Could not replace ${label}`)
  }

  return html.replace(pattern, replacement)
}

const buildRouteHtml = (template, page) => {
  const metaTitle = toMetaTitle(page.title)
  const escapedTitle = escapeHtml(metaTitle)
  const escapedDescription = escapeHtml(page.description)
  const pageUrl = toAbsoluteUrl(page.path)
  const escapedPageUrl = escapeHtml(pageUrl)
  const schemaJson = buildStructuredData({
    title: metaTitle,
    description: page.description,
    pageUrl,
  }).replaceAll('</script', '<\\/script')

  let html = template
  html = replaceOrThrow(html, /<title>[\s\S]*?<\/title>/, `<title>${escapedTitle}</title>`, 'title')
  html = replaceOrThrow(html, /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/, `<meta name="description" content="${escapedDescription}" />`, 'meta description')
  html = replaceOrThrow(html, /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/, `<link rel="canonical" href="${escapedPageUrl}" />`, 'canonical')
  html = replaceOrThrow(html, /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/, `<meta property="og:url" content="${escapedPageUrl}" />`, 'og:url')
  html = replaceOrThrow(html, /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/, `<meta property="og:title" content="${escapedTitle}" />`, 'og:title')
  html = replaceOrThrow(html, /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/, `<meta property="og:description" content="${escapedDescription}" />`, 'og:description')
  html = replaceOrThrow(html, /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/, `<meta name="twitter:title" content="${escapedTitle}" />`, 'twitter:title')
  html = replaceOrThrow(html, /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/, `<meta name="twitter:description" content="${escapedDescription}" />`, 'twitter:description')
  html = replaceOrThrow(
    html,
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${schemaJson}</script>`,
    'json-ld',
  )

  return html
}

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
      const indexHtmlPath = path.resolve(outDir, 'index.html')

      if (fs.existsSync(htaccessSource)) {
        fs.copyFileSync(htaccessSource, path.resolve(outDir, '.htaccess'))
      }

      if (fs.existsSync(headersSource)) {
        fs.copyFileSync(headersSource, path.resolve(outDir, '_headers'))
      }

      if (fs.existsSync(indexHtmlPath)) {
        const template = fs.readFileSync(indexHtmlPath, 'utf8')
        const shellPages = [...staticShellPages, ...courseShellPages].filter((page) => page.path !== '/')

        shellPages.forEach((page) => {
          const outputPath = path.resolve(outDir, `${page.path.replace(/^\/+/, '')}.html`)
          fs.mkdirSync(path.dirname(outputPath), { recursive: true })
          fs.writeFileSync(outputPath, buildRouteHtml(template, page))
        })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true,
    allowedHosts: 'all',
  },
  resolve: {
    alias: {
      tslib: path.resolve('src/vendor/tslib.js'),
    },
  },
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

    /* Cross-Origin isolation keeps Stockfish multi-threading available in build, dev, and preview. */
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
