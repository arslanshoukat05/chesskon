import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import JavaScriptObfuscator from 'javascript-obfuscator'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')
const distDir = path.resolve(rootDir, 'dist')

const obfuscationOptions = {
  compact: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: false,
  identifierNamesGenerator: 'hexadecimal',
  ignoreImports: true,
  numbersToExpressions: false,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 10,
  stringArray: true,
  stringArrayCallsTransform: false,
  stringArrayEncoding: ['base64'],
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayThreshold: 0.72,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
}

async function collectJavaScriptFiles(directory) {
  const directoryEntries = await fs.readdir(directory, { withFileTypes: true })
  const nestedFiles = await Promise.all(
    directoryEntries.map(async (entry) => {
      const fullPath = path.resolve(directory, entry.name)

      if (entry.isDirectory()) {
        return collectJavaScriptFiles(fullPath)
      }

      return fullPath.endsWith('.js') ? [fullPath] : []
    }),
  )

  return nestedFiles.flat()
}

try {
  const distStats = await fs.stat(distDir)
  if (!distStats.isDirectory()) {
    throw new Error('dist is not a directory')
  }
} catch {
  console.error(`Secure obfuscation requires an existing production build at ${distDir}. Run npm.cmd run build first.`)
  process.exit(1)
}

const javascriptFiles = await collectJavaScriptFiles(distDir)

if (javascriptFiles.length === 0) {
  console.error(`No JavaScript bundles were found in ${distDir}. Run npm.cmd run build first.`)
  process.exit(1)
}

await Promise.all(
  javascriptFiles.map(async (filePath) => {
    const source = await fs.readFile(filePath, 'utf8')
    const obfuscatedSource = JavaScriptObfuscator
      .obfuscate(source, obfuscationOptions)
      .getObfuscatedCode()

    await fs.writeFile(filePath, obfuscatedSource)
  }),
)

console.log(`Obfuscated ${javascriptFiles.length} emitted JavaScript files in ${distDir}`)
