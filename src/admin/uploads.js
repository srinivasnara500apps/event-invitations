import { computed, inject, markRaw, onBeforeUnmount, onMounted, provide, reactive, toRaw, toValue } from 'vue'
import { adminApi } from './api'
import { rowKey } from './form'
import { parseCloudinaryUrl } from '../../server/lib/mediaUrl.js'
import { checkFileSize, checkFileType, prepareImage, sendToCloudinary, UploadError } from './utils/upload.js'

/**
 * Uploads on the wedding editor. Each upload belongs to one value in the form (a photo's address, the
 * music address) and fills it in when Cloudinary has stored the file. Uploads are keyed by the object
 * holding that value, so a gallery row keeps its upload while rows are moved around.
 */

const UPLOADS = Symbol('admin-uploads')
const MAX_PARALLEL = 3
/** A signature is reused while it has this long left (Cloudinary accepts one for an hour). */
const SIGNATURE_MARGIN_MS = 10 * 60 * 1000

/** The key of the upload that fills `holder[field]`. */
export function uploadKey(holder, field) {
  return `${rowKey(holder)}:${field}`
}

/** Puts an uploaded photo into the form: its address and, for gallery photos, its size. */
export function applyUploadedPhoto(holder, field, result, { setSize = false } = {}) {
  holder[field] = result.url
  if (setSize) {
    if (result.width && result.height) {
      holder.width = result.width
      holder.height = result.height
    } else {
      delete holder.width
      delete holder.height
    }
    // An old thumbnail address would keep showing the previous photo in the carousel.
    delete holder.thumb
  }
}

/**
 * @param {object} options
 * @param {() => string} options.weddingId
 * @param {() => boolean} options.enabled whether this server has uploads switched on
 */
export function provideUploads({ weddingId, enabled }) {
  /** key -> { key, kind, fileName, file, phase: queued|preparing|uploading|error, progress, error, retry } */
  const tasks = reactive(new Map())
  const signatures = new Map()
  let running = 0

  async function signature(kind, { fresh = false } = {}) {
    const id = toValue(weddingId)
    const cached = signatures.get(kind)
    const usable = cached && cached.weddingId === id && Date.parse(cached.upload.expiresAt) - Date.now() > SIGNATURE_MARGIN_MS
    if (usable && !fresh) return cached.upload
    try {
      const { upload } = await adminApi.requestUpload(id, kind)
      signatures.set(kind, { weddingId: id, upload })
      return upload
    } catch (error) {
      throw new UploadError(error.message, { retry: error.status === 0 || error.status >= 500 })
    }
  }

  async function upload(task) {
    const { kind } = task
    let signed = await signature(kind)
    const typeProblem = checkFileType(task.file, { kind, formats: signed.formats })
    if (typeProblem) throw new UploadError(typeProblem, { retry: false })

    let file = task.file
    let width = null
    let height = null
    if (kind === 'image') ({ file, width, height } = await prepareImage(task.file))
    const sizeProblem = checkFileSize(file, { kind, maxBytes: signed.maxBytes })
    if (sizeProblem) throw new UploadError(sizeProblem, { retry: false })

    task.phase = 'uploading'
    const send = (fields) =>
      sendToCloudinary(fields, file, {
        signal: task.controller.signal,
        onProgress: (fraction) => {
          task.progress = fraction
        },
      })
    let response
    try {
      response = await send(signed)
    } catch (error) {
      if (error.status !== 401) throw error
      // The signature may have run out while the page was open: ask for a new one, once.
      signed = await signature(kind, { fresh: true })
      task.progress = 0
      response = await send(signed)
    }
    if (!parseCloudinaryUrl(response.secure_url)) throw new UploadError('Cloudinary answered with an unexpected address.')
    return {
      url: response.secure_url,
      width: response.width ?? width,
      height: response.height ?? height,
      bytes: response.bytes ?? file.size,
      fileName: task.fileName,
    }
  }

  const isCurrent = (task) => toRaw(tasks.get(task.key)) === toRaw(task)

  async function run(task) {
    running += 1
    task.phase = 'preparing'
    try {
      const result = await upload(task)
      if (!isCurrent(task)) return
      tasks.delete(task.key)
      task.onDone(result)
    } catch (error) {
      if (!isCurrent(task)) return
      if (error?.name === 'AbortError') {
        tasks.delete(task.key)
        return
      }
      task.phase = 'error'
      task.error = error?.message || 'The upload failed.'
      task.retry = error?.retry !== false
    } finally {
      running -= 1
      pump()
    }
  }

  function pump() {
    for (const task of tasks.values()) {
      if (running >= MAX_PARALLEL) return
      if (task.phase === 'queued') run(task)
    }
  }

  /**
   * Uploads `file` for the value with this key; `onDone(result)` puts it into the form.
   * A new upload for the same key replaces one still running.
   */
  function start(key, file, { kind, onDone }) {
    cancel(key)
    tasks.set(key, {
      key,
      kind,
      fileName: file.name,
      file: markRaw(file),
      controller: markRaw(new AbortController()),
      onDone: markRaw(onDone),
      phase: 'queued',
      progress: 0,
      error: '',
      retry: true,
    })
    pump()
  }

  function cancel(key) {
    const task = tasks.get(key)
    if (!task) return
    tasks.delete(key)
    task.controller.abort()
  }

  function retry(key) {
    const task = tasks.get(key)
    if (task?.phase === 'error') start(key, task.file, { kind: task.kind, onDone: task.onDone })
  }

  function cancelAll() {
    for (const key of [...tasks.keys()]) cancel(key)
  }

  // A file dropped next to a drop zone would otherwise open in the tab, losing unsaved changes.
  function ignoreStrayDrop(event) {
    if ([...(event.dataTransfer?.types ?? [])].includes('Files')) event.preventDefault()
  }
  onMounted(() => {
    window.addEventListener('dragover', ignoreStrayDrop)
    window.addEventListener('drop', ignoreStrayDrop)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('dragover', ignoreStrayDrop)
    window.removeEventListener('drop', ignoreStrayDrop)
    cancelAll()
  })

  const controller = {
    enabled: computed(() => Boolean(toValue(enabled))),
    tasks,
    /** Uploads not yet finished (failed ones excluded). */
    active: computed(() => [...tasks.values()].filter((task) => task.phase !== 'error').length),
    get: (key) => tasks.get(key) ?? null,
    start,
    cancel,
    retry,
    dismiss: (key) => tasks.delete(key),
    cancelAll,
  }
  provide(UPLOADS, controller)
  return controller
}

/** The editor's uploads, or null outside it (fields then offer web addresses only). */
export function useUploads() {
  return inject(UPLOADS, null)
}
