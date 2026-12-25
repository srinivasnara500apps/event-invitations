import { createHash } from 'node:crypto'
import { parseCloudinaryUrl } from './mediaUrl.js'

/**
 * Cloudinary, without its SDK: photos, music and videos go straight from the admin panel to Cloudinary with a
 * signature from this server (so they never pass through it), and the server cleans up a deleted
 * wedding's files through Cloudinary's Admin API. The API secret never leaves the server.
 */

const FOLDER_PATTERN = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/
/**
 * Cloudinary accounts file uploads in one of two ways. Accounts created since June 2024 use "dynamic"
 * folders (the Media Library folder and the file's address are set separately); older ones use "fixed"
 * folders (the folder is part of the address). Uploads are signed accordingly.
 */
export const FOLDER_MODES = Object.freeze(['dynamic', 'fixed'])

/** What each kind of upload accepts. Sizes follow Cloudinary's free-plan limits (images 10 MB). */
export const UPLOAD_KINDS = Object.freeze({
  image: {
    resourceType: 'image',
    formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
    maxBytes: 10 * 1024 * 1024,
  },
  audio: {
    // Cloudinary files audio under its "video" resource type.
    resourceType: 'video',
    formats: ['mp3', 'm4a', 'mp4', 'aac'],
    maxBytes: 15 * 1024 * 1024,
  },
  video: {
    // A video whose sound becomes the music: the invitation asks for it as MP3, which Cloudinary
    // makes from the video the first time it is played. Cloudinary converts videos this way only up
    // to 40 MB on its free plan (larger ones need a paid plan), so that is the limit here.
    resourceType: 'video',
    formats: ['mp4', 'mov', 'm4v', 'webm'],
    maxBytes: 40 * 1024 * 1024,
  },
})

/**
 * Reads the Cloudinary settings: either CLOUDINARY_URL (as shown on the Cloudinary dashboard,
 * cloudinary://<api key>:<api secret>@<cloud name>) or the three separate variables.
 * Returns null when nothing is set: the site then runs with uploads switched off.
 * Error messages never include the secret.
 */
export function readCloudinaryConfig(env = process.env) {
  let cloudName = env.CLOUDINARY_CLOUD_NAME?.trim() ?? ''
  let apiKey = env.CLOUDINARY_API_KEY?.trim() ?? ''
  let apiSecret = env.CLOUDINARY_API_SECRET?.trim() ?? ''

  const url = env.CLOUDINARY_URL?.trim()
  if (url) {
    let parsed
    try {
      parsed = new URL(url)
    } catch {
      parsed = null
    }
    if (!parsed || parsed.protocol !== 'cloudinary:' || !parsed.username || !parsed.password || !parsed.hostname) {
      throw new Error('CLOUDINARY_URL must look like cloudinary://<api key>:<api secret>@<cloud name> (copy it from the Cloudinary dashboard).')
    }
    cloudName = parsed.hostname
    apiKey = decodeURIComponent(parsed.username)
    apiSecret = decodeURIComponent(parsed.password)
  }

  if (!cloudName && !apiKey && !apiSecret) return null
  const missing = [
    !cloudName && 'CLOUDINARY_CLOUD_NAME',
    !apiKey && 'CLOUDINARY_API_KEY',
    !apiSecret && 'CLOUDINARY_API_SECRET',
  ].filter(Boolean)
  if (missing.length) throw new Error(`Cloudinary is partly configured: ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} missing.`)
  // The dashboard shows the line as cloudinary://<your_api_key>:<your_api_secret>@cloud until the secret is revealed.
  if (/[<>]/.test(apiKey + apiSecret + cloudName)) {
    throw new Error('The Cloudinary settings still contain a placeholder such as <your_api_secret>: replace it with the real value.')
  }
  if (!/^[A-Za-z0-9_-]+$/.test(cloudName)) throw new Error('The Cloudinary cloud name may only contain letters, numbers, "-" and "_".')

  const folder = (env.CLOUDINARY_FOLDER?.trim() || 'wedding-invitations').replace(/^\/+|\/+$/g, '')
  if (!FOLDER_PATTERN.test(folder)) {
    throw new Error('CLOUDINARY_FOLDER may only contain letters, numbers, "-", "_" and "/" between names.')
  }
  // Normally asked from Cloudinary; can be set when the API key may not read the account settings.
  const folderMode = env.CLOUDINARY_FOLDER_MODE?.trim().toLowerCase() || null
  if (folderMode && !FOLDER_MODES.includes(folderMode)) {
    throw new Error('CLOUDINARY_FOLDER_MODE must be "dynamic" or "fixed" (or left empty to ask Cloudinary).')
  }
  return { cloudName, apiKey, apiSecret, folder, folderMode }
}

/**
 * Cloudinary's request signature: the parameters sorted by name as "key=value" joined with "&",
 * followed by the API secret, hashed with SHA-1.
 */
export function signParams(params, apiSecret) {
  const payload = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${Array.isArray(params[key]) ? params[key].join(',') : params[key]}`)
    .join('&')
  return createHash('sha1').update(payload + apiSecret).digest('hex')
}

export class CloudinaryError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'CloudinaryError'
    this.status = status
  }
}

/**
 * @param {{ cloudName: string, apiKey: string, apiSecret: string, folder: string }} config
 * @param {{ fetch?: typeof fetch, now?: () => number, timeoutMs?: number }} [options]
 */
export function createCloudinary(config, { fetch = globalThis.fetch, now = Date.now, timeoutMs = 15_000 } = {}) {
  const { cloudName, apiKey, apiSecret, folder: rootFolder, folderMode: configuredMode = null } = config
  const apiBase = `https://api.cloudinary.com/v1_1/${cloudName}`
  const authorization = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`

  async function adminRequest(method, path, query = []) {
    const search = new URLSearchParams(query).toString()
    let response
    try {
      response = await fetch(`${apiBase}${path}${search ? `?${search}` : ''}`, {
        method,
        headers: { Authorization: authorization },
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      throw new CloudinaryError(`Could not reach Cloudinary (${error.name === 'TimeoutError' ? 'timed out' : error.message}).`)
    }
    let body = null
    try {
      body = await response.json()
    } catch {
      body = null
    }
    if (!response.ok) {
      throw new CloudinaryError(`Cloudinary answered ${response.status}: ${body?.error?.message ?? 'no details'}`, response.status)
    }
    return body
  }

  const weddingFolder = (weddingId) => `${rootFolder}/${weddingId}`
  const assetKey = (asset) => `${asset.resourceType}:${asset.publicId}`

  // Asked once, as Cloudinary recommends for integrations; a failed attempt is retried next time.
  let modeRequest = configuredMode ? Promise.resolve(configuredMode) : null
  function folderMode() {
    modeRequest ??= adminRequest('GET', '/config', [['settings', 'true']]).then(
      (body) => (body?.settings?.folder_mode === 'dynamic' ? 'dynamic' : 'fixed'),
      (error) => {
        modeRequest = null
        throw error
      },
    )
    return modeRequest
  }

  return {
    cloudName,
    rootFolder,
    weddingFolder,
    assetKey,
    folderMode,

    /**
     * Everything the browser needs to upload one kind of file into a wedding's folder.
     * The signature covers the folder and the allowed formats, so they cannot be changed by the browser.
     * Cloudinary accepts a signature for one hour. Either way, the file's address starts with the
     * wedding's folder, which is how a deleted wedding's files are found.
     */
    async signUpload({ weddingId, kind }) {
      const spec = UPLOAD_KINDS[kind]
      if (!spec) throw new Error(`Unknown upload kind "${kind}".`)
      const folder = weddingFolder(weddingId)
      const placement =
        (await folderMode()) === 'dynamic' ? { asset_folder: folder, public_id_prefix: folder } : { folder }
      const params = {
        allowed_formats: spec.formats.join(','),
        ...placement,
        tags: `wedding-${weddingId}`,
        timestamp: Math.floor(now() / 1000),
        // Keeps the file's own name (plus a few random characters), so files are recognisable in
        // Cloudinary's Media Library and in the admin panel.
        use_filename: 'true',
      }
      return {
        url: `${apiBase}/${spec.resourceType}/upload`,
        fields: { ...params, api_key: apiKey, signature: signParams(params, apiSecret) },
        maxBytes: spec.maxBytes,
        formats: spec.formats,
        expiresAt: new Date((params.timestamp + 3600) * 1000).toISOString(),
      }
    },

    /** The Cloudinary file behind an address on this cloud, or null for anything else. */
    assetFromUrl(url) {
      const parsed = parseCloudinaryUrl(url)
      if (!parsed || parsed.cloudName !== cloudName) return null
      return { resourceType: parsed.resourceType, publicId: parsed.publicId }
    },

    /** Every file whose public id starts with `prefix`, photos and audio alike. */
    async listAssets(prefix) {
      const assets = []
      for (const resourceType of ['image', 'video']) {
        let cursor = null
        do {
          const query = [
            ['prefix', prefix],
            ['max_results', '500'],
          ]
          if (cursor) query.push(['next_cursor', cursor])
          const body = await adminRequest('GET', `/resources/${resourceType}/upload`, query)
          for (const resource of body?.resources ?? []) assets.push({ resourceType, publicId: resource.public_id })
          cursor = body?.next_cursor ?? null
        } while (cursor)
      }
      return assets
    },

    /** Deletes files, 100 per request (Cloudinary's limit). Returns how many went and how many failed. */
    async deleteAssets(assets) {
      let deleted = 0
      let failed = 0
      for (const resourceType of ['image', 'video']) {
        const ids = assets.filter((asset) => asset.resourceType === resourceType).map((asset) => asset.publicId)
        for (let i = 0; i < ids.length; i += 100) {
          const batch = ids.slice(i, i + 100)
          try {
            const body = await adminRequest(
              'DELETE',
              `/resources/${resourceType}/upload`,
              batch.map((id) => ['public_ids[]', id]),
            )
            for (const id of batch) {
              const outcome = body?.deleted?.[id]
              if (outcome === 'deleted' || outcome === 'not_found') deleted += 1
              else failed += 1
            }
          } catch {
            failed += batch.length
          }
        }
      }
      return { deleted, failed }
    },

    /** Removes an empty folder. Cloudinary refuses while files remain, which is fine to ignore. */
    async deleteFolder(path) {
      await adminRequest('DELETE', `/folders/${path.split('/').map(encodeURIComponent).join('/')}`)
    },

    /** Checks the credentials (used by `npm run media:check`). */
    async ping() {
      return adminRequest('GET', '/ping')
    },
  }
}
