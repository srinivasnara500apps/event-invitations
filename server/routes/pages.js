import path from 'node:path'
import { isDatabaseUnavailable } from '../db.js'
import { normalizeSlug } from '../lib/slug.js'
import { buildContentSecurityPolicy } from '../lib/contentSecurityPolicy.js'
import { buildWeddingHead, hasMetaMarkers, injectHead } from '../lib/pageMeta.js'

const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,100}$/

/** Classifies a request path: the site root, an invitation, a client preview, the admin panel, or anything else. */
export function matchPage(pathname) {
  const trimmed = pathname.replace(/\/+$/, '')
  if (trimmed === '') return { kind: 'home' }
  const segments = trimmed.slice(1).split('/')

  if (segments[0] === 'admin') return { kind: 'admin' }
  if (segments[0] === 'preview' && segments.length === 2 && PREVIEW_TOKEN_PATTERN.test(segments[1])) {
    return { kind: 'preview', token: segments[1] }
  }
  if (segments.length === 1) {
    const slug = normalizeSlug(segments[0])
    if (slug) return { kind: 'invitation', slug }
  }
  return { kind: 'unknown' }
}

/**
 * Serves the single-page app's HTML for every page address.
 * Invitation and preview links are looked up first, so the HTML carries that couple's link preview,
 * their data (so the app needs no second request) and the right status code.
 */
export function createPageHandler({ weddings, getTemplate, publicSiteUrl = '', development = false, logger = console }) {
  let warnedAboutMarkers = false
  const policies = {
    // The admin panel and private previews must never be shown inside another site's frame.
    private: buildContentSecurityPolicy({ development, frameAncestors: "'none'" }),
    public: buildContentSecurityPolicy({ development, frameAncestors: "'self'" }),
  }

  async function headFor(page, siteUrl) {
    if (page.kind === 'invitation') {
      const wedding = await weddings.findPublishedBySlug(page.slug)
      return wedding && buildWeddingHead(wedding, { siteUrl })
    }
    const preview = await weddings.findPreview(page.token)
    return (
      preview &&
      buildWeddingHead(preview.wedding, {
        siteUrl,
        pageUrl: `${siteUrl}/preview/${page.token}`,
        titlePrefix: 'Preview · ',
        dataKey: `preview:${page.token}`,
        payload: preview,
      })
    )
  }

  return async function pageHandler(req, res, next) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    // A missing image, script or audio file gets a real 404, never the HTML page.
    if (path.posix.extname(req.path)) return next()

    const template = await getTemplate(req.originalUrl)
    if (!warnedAboutMarkers && !hasMetaMarkers(template)) {
      warnedAboutMarkers = true
      logger.warn('[pages] index.html has no app-meta markers; per-wedding link previews are disabled.')
    }

    const page = matchPage(req.path)
    let status = page.kind === 'unknown' ? 404 : 200
    let html = template

    if (page.kind === 'invitation' || page.kind === 'preview') {
      try {
        const head = await headFor(page, publicSiteUrl || `${req.protocol}://${req.get('host')}`)
        if (head) html = injectHead(template, head)
        else status = 404
      } catch (error) {
        if (!isDatabaseUnavailable(error)) throw error
        // Still send the app: it shows its own "try again" screen when the API is down too.
        logger.error(`[pages] Database unavailable while rendering ${req.path}:`, error.message)
        status = 503
        res.set('Retry-After', '30')
      }
    }

    res.status(status).set({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    })
    if (page.kind !== 'home') res.set('X-Robots-Tag', 'noindex, nofollow')
    const isPrivate = page.kind === 'admin' || page.kind === 'preview'
    res.set('Content-Security-Policy', isPrivate ? policies.private : policies.public)
    if (isPrivate) res.set('X-Frame-Options', 'DENY')
    res.send(html)
  }
}
