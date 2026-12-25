import http from 'node:http'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import express from 'express'
import compression from 'compression'
import { ROOT_DIR, loadEnvFile, readConfig } from './config.js'
import { connectToDatabase, describeConnectionError } from './db.js'
import { createWeddingRepository } from './repositories/weddingRepository.js'
import { createStaffRepository } from './repositories/staffRepository.js'
import { createApp } from './app.js'
import { createCloudinary } from './lib/cloudinary.js'

/**
 * One Node server for everything: the guest pages, the API and per-couple link previews.
 *   npm run dev    -> development: Vite serves the frontend with hot reload
 *   npm start      -> production: serves the built files in dist/
 */
const isDevelopment = process.argv.includes('--dev')
process.env.NODE_ENV ||= isDevelopment ? 'development' : 'production'

async function createProductionFrontend() {
  const distDir = path.join(ROOT_DIR, 'dist')
  const indexFile = path.join(distDir, 'index.html')
  if (!existsSync(indexFile)) {
    throw new Error('dist/index.html was not found. Run "npm run build" before "npm start".')
  }
  const template = await readFile(indexFile, 'utf8')
  const assetsDir = path.join(distDir, 'assets') + path.sep

  return {
    getTemplate: async () => template,
    earlyMiddleware: [compression()],
    staticMiddleware: [
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          // Built JS/CSS have content hashes in their names, so they can be cached forever.
          res.setHeader(
            'Cache-Control',
            filePath.startsWith(assetsDir) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
          )
        },
      }),
    ],
    close: async () => {},
  }
}

async function createDevelopmentFrontend(httpServer) {
  const { createServer } = await import('vite')
  const vite = await createServer({
    root: ROOT_DIR,
    appType: 'custom',
    server: { middlewareMode: true, hmr: { server: httpServer } },
  })
  const indexFile = path.join(ROOT_DIR, 'index.html')

  return {
    getTemplate: async (url) => vite.transformIndexHtml(url, await readFile(indexFile, 'utf8')),
    earlyMiddleware: [],
    staticMiddleware: [vite.middlewares],
    close: () => vite.close(),
  }
}

function listen(server, { port, host }) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      server.off('error', reject)
      resolve()
    })
  })
}

/** Where the database is, for the start-up log (never the user name or password). */
function databaseHost(databaseUrl) {
  try {
    return new URL(databaseUrl).host
  } catch {
    return 'the configured server'
  }
}

async function main() {
  loadEnvFile()
  const config = readConfig({ isProduction: !isDevelopment })
  if (config.isProduction && !config.publicSiteUrl) {
    console.warn('[server] PUBLIC_SITE_URL is not set; link previews will use the address each request arrives on.')
  }

  let database
  try {
    database = await connectToDatabase(config)
  } catch (error) {
    throw new Error(describeConnectionError(error, config.databaseUrl))
  }

  const httpServer = http.createServer()
  const frontend = isDevelopment ? await createDevelopmentFrontend(httpServer) : await createProductionFrontend()

  const cloudinary = config.cloudinary ? createCloudinary(config.cloudinary) : null

  const app = createApp({
    weddings: createWeddingRepository(database),
    staff: createStaffRepository(database),
    cloudinary,
    development: isDevelopment,
    checkHealth: database.ping,
    getTemplate: frontend.getTemplate,
    publicSiteUrl: config.publicSiteUrl,
    trustProxy: config.trustProxy,
    earlyMiddleware: frontend.earlyMiddleware,
    staticMiddleware: frontend.staticMiddleware,
  })
  httpServer.on('request', app)

  await listen(httpServer, config)
  const { port } = httpServer.address()
  console.log(
    `[server] ${isDevelopment ? 'Development' : 'Production'} server ready on http://localhost:${port} ` +
      `(database schema "${database.schema}" on ${databaseHost(config.databaseUrl)})`,
  )
  console.log(
    cloudinary
      ? `[server] Uploads: on (Cloudinary cloud "${cloudinary.cloudName}", folder "${cloudinary.rootFolder}")`
      : '[server] Uploads: off (Cloudinary is not configured; see .env.example)',
  )

  let shuttingDown = false
  async function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`[server] ${signal} received, closing...`)
    const forceExit = setTimeout(() => process.exit(1), 10_000)
    forceExit.unref()

    const serverClosed = new Promise((resolve) => httpServer.close(resolve))
    httpServer.closeIdleConnections()
    await Promise.allSettled([serverClosed, frontend.close()])
    await database.close().catch(() => {})
    clearTimeout(forceExit)
  }
  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch((error) => {
  console.error(`[server] Failed to start: ${error.message}`)
  process.exit(1)
})
