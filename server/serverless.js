import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { ROOT_DIR, readConfig } from './config.js'
import { connectToDatabase, describeConnectionError, isDatabaseUnavailable } from './db.js'
import { createApp } from './app.js'
import { createWeddingRepository } from './repositories/weddingRepository.js'
import { createStaffRepository } from './repositories/staffRepository.js'
import { createCloudinary } from './lib/cloudinary.js'

/**
 * The whole server as one request handler, for serverless hosts (Vercel: api/index.js, vercel.json).
 *
 * The host's CDN serves the built files in dist/; this answers pages and the API. The page template
 * is moved out of dist/ at build time (scripts/prepare-vercel.mjs), so the CDN can never serve it
 * without each invitation's tags. The database connection is made on the first request and reused
 * while the instance stays warm.
 */
export const SERVERLESS_TEMPLATE = path.join(ROOT_DIR, 'dist-server', 'index.html')

const UNAVAILABLE_MESSAGE = 'The invitation service is temporarily unavailable. Please try again shortly.'

/** Settings from the environment, with defaults that fit a serverless host. Values that are set win. */
export function readServerlessConfig(env) {
  // Always behind the host's proxy, which reports the visitor's address and https.
  const defaults = { TRUST_PROXY: '1' }
  // On Vercel, links shared from the admin panel use the production address, even when it is opened
  // through a deployment's own address.
  if (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL) {
    defaults.PUBLIC_SITE_URL = `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  const merged = { ...defaults }
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined && value !== '') merged[key] = value
  }
  return readConfig({ isProduction: true, env: merged })
}

function sendUnavailable(req, res, { retry }) {
  res.statusCode = 503
  res.setHeader('Cache-Control', 'no-store')
  if (retry) res.setHeader('Retry-After', '30')
  if (req.url === '/api' || req.url?.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: { code: 'SERVICE_UNAVAILABLE', message: UNAVAILABLE_MESSAGE } }))
  } else {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.end(UNAVAILABLE_MESSAGE)
  }
}

export function createServerlessHandler({
  env = process.env,
  connect = connectToDatabase,
  readTemplate = () => readFile(SERVERLESS_TEMPLATE, 'utf8'),
  logger = console,
} = {}) {
  let starting = null

  async function start() {
    process.env.NODE_ENV ||= 'production'
    const config = readServerlessConfig(env)
    const template = await readTemplate()
    let database
    try {
      // Two connections per instance: the host starts more instances as visits grow.
      database = await connect({ databaseUrl: config.databaseUrl, databaseSchema: config.databaseSchema, poolSize: 2 })
    } catch (error) {
      throw Object.assign(new Error(describeConnectionError(error, config.databaseUrl)), { code: error?.code, cause: error })
    }
    const app = createApp({
      weddings: createWeddingRepository(database),
      staff: createStaffRepository(database),
      cloudinary: config.cloudinary ? createCloudinary(config.cloudinary) : null,
      checkHealth: database.ping,
      getTemplate: async () => template,
      publicSiteUrl: config.publicSiteUrl,
      trustProxy: config.trustProxy,
      logger,
    })
    return { app, database }
  }

  async function handler(req, res) {
    starting ??= start().catch((error) => {
      starting = null // try again on the next request
      throw error
    })
    let app
    try {
      ;({ app } = await starting)
    } catch (error) {
      logger.error(`[server] Could not start: ${error.message}`)
      sendUnavailable(req, res, { retry: isDatabaseUnavailable(error) })
      return
    }
    // Resolves when the response is complete, so the host keeps the instance running until then.
    await new Promise((resolve) => {
      res.once('finish', resolve)
      res.once('close', resolve)
      app(req, res)
    })
  }

  /** Closes the database connection (tests; a serverless host simply freezes the instance). */
  handler.close = async () => {
    const current = starting
    starting = null
    const started = await current?.catch(() => null)
    await started?.database.close()
  }

  return handler
}
