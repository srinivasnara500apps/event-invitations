import { Router } from 'express'
import { normalizeSlug } from '../lib/slug.js'

export function sendApiError(res, status, code, message) {
  res.status(status).json({ error: { code, message } })
}

/**
 * Public, read-only API used by the guest invitation.
 * Only published weddings are visible; drafts and archived weddings answer 404 exactly like unknown slugs.
 */
export function createApiRouter({ weddings, checkHealth }) {
  const router = Router()

  router.use((req, res, next) => {
    // Edits must reach guests immediately, and invitation data should never appear in search results.
    res.set({ 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex, nofollow' })
    next()
  })

  router.get('/health', async (req, res) => {
    await checkHealth()
    res.json({ status: 'ok' })
  })

  router.get('/weddings/:slug', async (req, res) => {
    const slug = normalizeSlug(req.params.slug)
    const wedding = slug ? await weddings.findPublishedBySlug(slug) : null
    if (!wedding) {
      sendApiError(res, 404, 'WEDDING_NOT_FOUND', 'No published invitation exists at this address.')
      return
    }
    res.json(wedding)
  })

  /** The client's private review link: works for drafts too, so the couple can check before publishing. */
  router.get('/preview/:token', async (req, res) => {
    const preview = await weddings.findPreview(req.params.token)
    if (!preview) {
      sendApiError(res, 404, 'PREVIEW_NOT_FOUND', 'This preview link is no longer active.')
      return
    }
    res.json(preview)
  })

  router.use((req, res) => sendApiError(res, 404, 'NOT_FOUND', 'Unknown API endpoint.'))

  return router
}
