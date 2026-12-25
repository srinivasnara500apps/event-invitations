/**
 * Uploading a photo or music file straight from the browser to Cloudinary, with a signature from
 * our server. The pure helpers at the top are also tested in Node (utils.test.js).
 */

/** Photos are stored at most this many pixels on their longer side: sharp on any screen, and quick to upload. */
export const IMAGE_MAX_EDGE = 2560
const JPEG_QUALITY = 0.88
/** Types the browser can redraw. Others (HEIC on most browsers) are uploaded as they are. */
const REDRAWABLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const ACCEPT = {
  image: 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif',
  audio: 'audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.mp3,.m4a,.aac',
  video: 'video/mp4,video/quicktime,video/x-m4v,video/webm,.mp4,.mov,.m4v,.webm',
}

const KIND_NAMES = { image: 'photo', audio: 'music file', video: 'video' }

export class UploadError extends Error {
  constructor(message, { retry = true } = {}) {
    super(message)
    this.name = 'UploadError'
    /** Whether trying the same file again might work. */
    this.retry = retry
  }
}

export function fileExtension(name) {
  const match = /\.([A-Za-z0-9]+)$/.exec(String(name ?? ''))
  return match ? match[1].toLowerCase() : ''
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

/** Is this file one of the accepted formats? Returns an explanation when it is not. */
export function checkFileType(file, { kind, formats }) {
  const extension = fileExtension(file?.name)
  if (formats.includes(extension)) return ''
  const list = formats.filter((format) => format !== 'jpeg').map((format) => format.toUpperCase())
  const what = KIND_NAMES[kind] ?? 'file'
  return `“${file?.name || 'This file'}” is not a ${what} this site accepts. Use ${list.slice(0, -1).join(', ')} or ${list.at(-1)}.`
}

export function checkFileSize(file, { kind, maxBytes }) {
  if (file.size <= maxBytes) return ''
  const advice = {
    audio: 'Use a shorter track or a lower bit rate.',
    video: 'Trim it to the part with the music (most phones can, in the gallery), or save a smaller copy.',
  }[kind] ?? 'Export a smaller copy of the photo.'
  return `“${file.name}” is ${formatBytes(file.size)}; the most allowed is ${formatBytes(maxBytes)}. ${advice}`
}

/** Width and height that fit within `maxEdge`, keeping the proportions. */
export function scaleToFit(width, height, maxEdge = IMAGE_MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** Names cameras and phones give files ("IMG_2041.MOV", "VID-20250514-WA0003.mp4"), which make poor titles. */
const CAMERA_NAME = /^(?:img|vid|mov|mvi|pxl|dsc|dji|gopr|screen[ _-]?recording|whatsapp[ _]video|video)(?:[\s._-]|\d|\bat\b|wa\d+)*$/i

/** "01_Nadaswaram-Melam.mp3" -> "Nadaswaram Melam"; a camera's own name ("IMG_2041.MOV") gives "". */
export function titleFromFileName(name) {
  const base = String(name ?? '').replace(/\.[A-Za-z0-9]+$/, '')
  if (CAMERA_NAME.test(base.trim())) return ''
  return String(name ?? '')
    .replace(/\.[A-Za-z0-9]+$/, '')
    .replace(/^[\d\s._-]+(?=\D)/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
}

/** A clear message for an upload that Cloudinary refused. */
export function describeCloudinaryError(status, message = '') {
  const text = String(message)
  if (/file size too large|too large/i.test(text)) return new UploadError('This file is larger than Cloudinary allows.', { retry: false })
  if (/format|not allowed|invalid image|unsupported/i.test(text)) {
    return new UploadError('Cloudinary could not read this file, or it is not an accepted type.', { retry: false })
  }
  if (status === 401 || status === 403) {
    return new UploadError('Cloudinary refused the upload. An admin can check the settings with “npm run media:check”.')
  }
  if (status === 420 || status === 429) return new UploadError('Cloudinary is busy. Wait a minute and try again.')
  if (status >= 500) return new UploadError('Cloudinary had a problem. Try again in a moment.')
  return new UploadError(text ? `Cloudinary refused the file: ${text}` : `Cloudinary refused the file (${status}).`)
}

// ---- Browser-only below --------------------------------------------------------------------------

function canvasToBlob(canvas, type, quality) {
  if (canvas.convertToBlob) return canvas.convertToBlob({ type, quality })
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The photo could not be redrawn.'))), type, quality),
  )
}

/**
 * Redraws a photo as a JPEG of at most IMAGE_MAX_EDGE pixels. Besides making big camera photos quick to
 * upload, redrawing leaves out the hidden details phones store in photos, such as where they were taken.
 * Files the browser cannot read (HEIC, mostly) are returned unchanged; Cloudinary converts them.
 * @returns {Promise<{ file: File, width: number | null, height: number | null }>}
 */
export async function prepareImage(file) {
  if (!REDRAWABLE_TYPES.has(file.type) || typeof createImageBitmap !== 'function') {
    return { file, width: null, height: null }
  }
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const { width, height } = scaleToFit(bitmap.width, bitmap.height)
    const canvas =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(width, height)
        : Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d')
    // JPEG has no transparency: transparent parts of a PNG become white, not black.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)
    const blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY)
    const name = `${file.name.replace(/\.[A-Za-z0-9]+$/, '') || 'photo'}.jpg`
    return { file: new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified }), width, height }
  } catch {
    return { file, width: null, height: null }
  } finally {
    bitmap?.close?.()
  }
}

/**
 * Sends a file to Cloudinary with the signed fields from our server.
 * @param {{ url: string, fields: Record<string, string | number> }} signed
 * @param {File} file
 * @param {{ onProgress?: (fraction: number) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<object>} Cloudinary's description of the stored file (secure_url, width, height…)
 */
export function sendToCloudinary(signed, file, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Upload cancelled', 'AbortError'))
    const body = new FormData()
    for (const [key, value] of Object.entries(signed.fields)) body.append(key, String(value))
    body.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', signed.url)
    xhr.responseType = 'json'
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    xhr.onload = () => {
      const response = xhr.response
      if (xhr.status >= 200 && xhr.status < 300 && response?.secure_url) resolve(response)
      else {
        const error = describeCloudinaryError(xhr.status, response?.error?.message)
        error.status = xhr.status
        reject(error)
      }
    }
    xhr.onerror = () => reject(new UploadError('The upload stopped. Check your connection and try again.'))
    xhr.ontimeout = xhr.onerror
    const abort = () => xhr.abort()
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
    signal?.addEventListener('abort', abort, { once: true })
    xhr.onloadend = () => signal?.removeEventListener('abort', abort)
    xhr.send(body)
  })
}
