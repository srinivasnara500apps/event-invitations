import path from 'node:path'
import { readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { ROOT_DIR, loadEnvFile, readConfig } from '../config.js'
import { connectToDatabase, describeConnectionError } from '../db.js'
import { createWeddingRepository, migrateWeddingRecords } from '../repositories/weddingRepository.js'
import { normalizeSlug } from '../lib/slug.js'
import { sanitizeWeddingContent, WEDDING_STATUSES } from '../lib/weddingContent.js'

/**
 * Loads the weddings in server/seed/weddings/ into MongoDB.
 *   npm run db:seed                   adds weddings that do not exist yet; existing ones are left alone
 *   npm run db:seed -- --overwrite    replaces existing weddings with the seed files
 */
const SEED_DIR = path.join(ROOT_DIR, 'server', 'seed', 'weddings')
const KNOWN_FLAGS = new Set(['--overwrite'])

function checkSeed(file, seed) {
  const problems = []
  if (normalizeSlug(seed?.slug) !== seed?.slug) {
    problems.push('slug must be lower-case words joined by hyphens and must not be a reserved word.')
  }
  if (!WEDDING_STATUSES.includes(seed?.status)) problems.push(`status must be one of: ${WEDDING_STATUSES.join(', ')}.`)
  const { content, errors } = sanitizeWeddingContent(seed?.content)
  problems.push(...errors.map(({ path, message }) => `content.${path}: ${message}`))
  // Stored exactly as the admin panel would save it.
  if (seed) seed.content = content
  return problems.map((problem) => `${file}: ${problem}`)
}

async function loadSeeds() {
  const files = (await readdir(SEED_DIR)).filter((file) => file.endsWith('.js')).sort()
  const seeds = []
  for (const file of files) {
    const { default: seed } = await import(pathToFileURL(path.join(SEED_DIR, file)).href)
    seeds.push({ file, seed })
  }
  return seeds
}

async function main() {
  const flags = process.argv.slice(2)
  const unknown = flags.filter((flag) => !KNOWN_FLAGS.has(flag))
  if (unknown.length) throw new Error(`Unknown option(s): ${unknown.join(' ')}. Supported: --overwrite`)
  const overwrite = flags.includes('--overwrite')

  const seeds = await loadSeeds()
  if (!seeds.length) throw new Error(`No seed files found in ${SEED_DIR}.`)

  // Check every file before writing anything, so a bad file never leaves the database half-seeded.
  const problems = seeds.flatMap(({ file, seed }) => checkSeed(file, seed))
  const slugs = seeds.map(({ seed }) => seed.slug)
  const duplicates = slugs.filter((slug, index) => slugs.indexOf(slug) !== index)
  if (duplicates.length) problems.push(`Duplicate slug(s): ${[...new Set(duplicates)].join(', ')}`)
  if (problems.length) throw new Error(`Seed data is invalid:\n  - ${problems.join('\n  - ')}`)

  loadEnvFile()
  const config = readConfig({ isProduction: false })
  const { client, db } = await connectToDatabase(config).catch((error) => {
    throw new Error(describeConnectionError(error, config.mongoUri))
  })
  try {
    await migrateWeddingRecords(db)
    const weddings = createWeddingRepository(db)
    for (const { seed } of seeds) {
      const result = await weddings.save(seed, { overwrite })
      const note = result === 'skipped' ? ' (already exists; run with --overwrite to replace it)' : ''
      console.log(`[seed] ${seed.slug}: ${result}${note}`)
    }
    console.log(`[seed] Done. Database "${config.mongoDbName}".`)
  } finally {
    await client.close()
  }
}

main().catch((error) => {
  console.error(`[seed] ${error.message}`)
  process.exit(1)
})
