import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DEFAULT_SCHEMA, isValidSchemaName } from './db.js'
import { readCloudinaryConfig } from './lib/cloudinary.js'

export const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url))

/**
 * Loads `.env` from the project root, if present. Variables already set in the real
 * environment (e.g. by the hosting platform) take precedence over the file.
 */
export function loadEnvFile() {
  const file = `${ROOT_DIR}.env`
  if (existsSync(file)) process.loadEnvFile(file)
}

function readPort(value, fallback) {
  if (value === undefined || value === '') return fallback
  const port = Number(value)
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT must be a whole number between 0 and 65535 (got "${value}").`)
  }
  return port
}

function readSiteUrl(value) {
  if (!value) return ''
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`PUBLIC_SITE_URL must be an absolute URL such as https://invites.example.com (got "${value}").`)
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('PUBLIC_SITE_URL must start with https:// or http://.')
  }
  // Stored without a trailing slash so paths can be appended directly.
  return url.href.replace(/\/+$/, '')
}

/** "1" or "true" trusts one proxy hop; a number trusts that many hops; anything else is passed to Express as-is. */
function readTrustProxy(value) {
  if (!value || value === '0' || value === 'false') return false
  if (value === 'true') return 1
  return /^\d+$/.test(value) ? Number(value) : value
}

function readDatabaseUrl(value) {
  if (!value) {
    throw new Error(
      'DATABASE_URL is not set. Add your Postgres connection string to .env (see .env.example). ' +
        'On Supabase: Connect → "Session pooler" → URI.',
    )
  }
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error('DATABASE_URL must start with postgresql:// or postgres://.')
  }
  return value
}

function readSchema(value) {
  const schema = value || DEFAULT_SCHEMA
  if (!isValidSchemaName(schema)) {
    throw new Error(`DATABASE_SCHEMA may only contain lower-case letters, digits and _ (got "${value}").`)
  }
  return schema
}

/** Reads configuration from environment variables. */
export function readConfig({ isProduction, env = process.env } = {}) {
  return Object.freeze({
    isProduction,
    host: env.HOST || '0.0.0.0',
    port: readPort(env.PORT, 3000),
    databaseUrl: readDatabaseUrl(env.DATABASE_URL),
    databaseSchema: readSchema(env.DATABASE_SCHEMA),
    publicSiteUrl: readSiteUrl(env.PUBLIC_SITE_URL),
    trustProxy: readTrustProxy(env.TRUST_PROXY),
    // Photo and music uploads; null (uploads switched off) when Cloudinary is not configured.
    cloudinary: readCloudinaryConfig(env),
  })
}
