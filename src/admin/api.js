/**
 * Client for the staff API (/api/admin). The session lives in an HttpOnly cookie the browser sends
 * automatically; this code never sees it.
 */

export class AdminApiError extends Error {
  constructor(status, { code = 'ERROR', message = 'Something went wrong.', fields = [] } = {}) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
    /** Field problems from validation: [{ path: 'groom.displayName', message }] */
    this.fields = fields
  }
}

let onSignedOut = () => {}

/** Called whenever the server says the session is gone (expired, signed out elsewhere, account disabled). */
export function setSignedOutHandler(handler) {
  onSignedOut = handler
}

async function request(method, path, body) {
  let response
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new AdminApiError(0, { code: 'NETWORK', message: 'Could not reach the server. Check your connection and try again.' })
  }

  if (response.status === 204) return null
  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const error = new AdminApiError(response.status, data?.error ?? { message: `The server answered ${response.status}.` })
    if (response.status === 401 && path !== '/session') onSignedOut()
    throw error
  }
  return data
}

const id = (value) => encodeURIComponent(value)

export const adminApi = {
  getSession: () => request('GET', '/session'),
  signIn: (email, password) => request('POST', '/session', { email, password }),
  signOut: () => request('DELETE', '/session'),

  listWeddings: ({ status = 'active', query = '' } = {}) =>
    request('GET', `/weddings?status=${id(status)}&q=${id(query)}`),
  checkSlug: (slug) => request('GET', `/slugs/${id(slug)}`),
  createWedding: (input) => request('POST', '/weddings', input),
  getWedding: (weddingId) => request('GET', `/weddings/${id(weddingId)}`),
  saveWedding: (weddingId, { revision, slug, content, client, notes }) =>
    request('PUT', `/weddings/${id(weddingId)}`, { revision, slug, content, client, notes }),
  setStatus: (weddingId, { status, revision }) => request('POST', `/weddings/${id(weddingId)}/status`, { status, revision }),
  renewPreviewLink: (weddingId, { revision }) => request('POST', `/weddings/${id(weddingId)}/preview-link`, { revision }),
  duplicateWedding: (weddingId) => request('POST', `/weddings/${id(weddingId)}/duplicate`, {}),
  /** Permission to upload one file straight to Cloudinary: { upload: { url, fields, maxBytes, formats, expiresAt } } */
  requestUpload: (weddingId, kind) => request('POST', `/weddings/${id(weddingId)}/uploads`, { kind }),
  /** { deleted: true, media: { removed, kept, failed } | null } */
  deleteWedding: (weddingId) => request('DELETE', `/weddings/${id(weddingId)}`),
}
