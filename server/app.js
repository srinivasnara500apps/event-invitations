import express from 'express'
import { isDatabaseUnavailable } from './db.js'
import { AppError } from './lib/errors.js'
import { createAdminRouter } from './routes/admin.js'
import { createApiRouter, sendApiError } from './routes/api.js'
import { createPageHandler } from './routes/pages.js'

function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    // Maps, WhatsApp and calendar links receive only the site's origin, never the couple's invitation link.
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
  })
  next()
}

function isApiRequest(req) {
  return req.originalUrl === '/api' || req.originalUrl.startsWith('/api/')
}

function createErrorHandler(logger) {
  // Express recognises error handlers by their four parameters.
  return function errorHandler(error, req, res, next) {
    // Too late to send an error page: let Express close the connection.
    if (res.headersSent) return next(error)

    // Expected outcomes with a meaning for the client: not found, validation, conflicts…
    if (error instanceof AppError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message, ...error.details } })
      return
    }

    const unavailable = isDatabaseUnavailable(error)
    // A URIError means the address itself was malformed (e.g. "%E0%A4"): the client's mistake, not ours.
    const clientStatus =
      error instanceof URIError
        ? 400
        : Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
          ? error.status
          : null
    const status = unavailable ? 503 : (clientStatus ?? 500)

    if (status >= 500) logger.error(`[server] ${req.method} ${req.originalUrl} failed:`, error)
    if (unavailable) res.set('Retry-After', '30')

    const tooLarge = status === 413
    const message = unavailable
      ? 'The invitation service is temporarily unavailable. Please try again shortly.'
      : status >= 500
        ? 'Something went wrong on our side.'
        : tooLarge
          ? 'This is too large to save.'
          : 'The request could not be understood.'

    if (isApiRequest(req)) {
      const code = unavailable ? 'SERVICE_UNAVAILABLE' : status >= 500 ? 'INTERNAL_ERROR' : tooLarge ? 'TOO_LARGE' : 'BAD_REQUEST'
      sendApiError(res, status, code, message)
    } else {
      res.status(status).type('text/plain').send(message)
    }
  }
}

/**
 * Builds the Express app. Mode-specific pieces (Vite in development, built files and compression
 * in production) are passed in, so tests can create the app with an in-memory repository.
 * The admin API is included when a staff repository is given; uploads work when a Cloudinary client is given.
 */
export function createApp({
  weddings,
  staff = null,
  cloudinary = null,
  development = false,
  checkHealth,
  getTemplate,
  publicSiteUrl = '',
  trustProxy = false,
  earlyMiddleware = [],
  staticMiddleware = [],
  logger = console,
}) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', trustProxy)

  app.use(securityHeaders)
  for (const middleware of earlyMiddleware) app.use(middleware)

  // The admin API is mounted first: the public API answers 404 for anything it does not know.
  if (staff) app.use('/api/admin', createAdminRouter({ weddings, staff, cloudinary, publicSiteUrl, logger }))
  app.use('/api', createApiRouter({ weddings, checkHealth }))
  // The raw template must never be served as a file: it lacks the per-wedding tags.
  app.get('/index.html', (req, res) => res.redirect(301, '/'))
  for (const middleware of staticMiddleware) app.use(middleware)
  app.use(createPageHandler({ weddings, getTemplate, publicSiteUrl, development, logger }))

  app.use((req, res) => res.status(404).type('text/plain').send('Not found'))
  app.use(createErrorHandler(logger))

  return app
}
