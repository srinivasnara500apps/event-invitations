import { existsSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

/**
 * Runs after "vite build" on Vercel (npm run build:vercel). Vercel's CDN serves everything in dist/,
 * and it would serve dist/index.html for "/" as it is, without the invitation's link-preview tags and
 * security headers. So the template moves to dist-server/, where only the server function reads it.
 * Locally, use "npm run build" instead: "npm start" reads dist/index.html.
 */
const root = fileURLToPath(new URL('..', import.meta.url))
const from = `${root}dist/index.html`
const toDir = `${root}dist-server`

if (!existsSync(from)) {
  console.error('[prepare-vercel] dist/index.html was not found. Run "vite build" first.')
  process.exit(1)
}
await rm(toDir, { recursive: true, force: true })
await mkdir(toDir, { recursive: true })
await rename(from, `${toDir}/index.html`)
console.log('[prepare-vercel] Moved the page template to dist-server/index.html.')
