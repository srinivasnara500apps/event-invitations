import { readonly, ref } from 'vue'
import { adminApi, setSignedOutHandler } from './api'

/**
 * Who is signed in to the admin panel. This is the one piece of shared admin state:
 * the header, the route guard and the views all need it.
 */
const staff = ref(null)
/** The address guests use (PUBLIC_SITE_URL, or the address this panel is open on). */
const siteUrl = ref(typeof window === 'undefined' ? '' : window.location.origin)
/** Whether this server can take photo and music uploads (Cloudinary is configured). */
const uploadsEnabled = ref(false)
let checked = false
let pending = null

const endedListeners = new Set()

// Called on every 401 from the API, so a second attempt while signed out is explained again.
setSignedOutHandler(() => {
  staff.value = null
  // Ask the server again on the next page change: the person may have signed in again in another tab.
  checked = false
  for (const listener of endedListeners) listener()
})

/** Runs `listener` whenever the server reports that the session is gone. Returns a function that stops it. */
export function onSessionEnded(listener) {
  endedListeners.add(listener)
  return () => endedListeners.delete(listener)
}

function accept(response) {
  staff.value = response.staff
  if (response.siteUrl) siteUrl.value = response.siteUrl
  uploadsEnabled.value = Boolean(response.uploads)
  checked = true
  return staff.value
}

/** Asks the server once whether the browser has a valid session. */
async function ensureSession() {
  if (checked) return staff.value
  pending ??= adminApi
    .getSession()
    .then(accept)
    .catch((error) => {
      if (error.status !== 401) throw error
      staff.value = null
      checked = true
      return null
    })
    .finally(() => {
      pending = null
    })
  return pending
}

async function signIn(email, password) {
  return accept(await adminApi.signIn(email, password))
}

async function signOut() {
  try {
    await adminApi.signOut()
  } finally {
    staff.value = null
    checked = true
  }
}

export function useAdminSession() {
  return {
    staff: readonly(staff),
    siteUrl: readonly(siteUrl),
    uploadsEnabled: readonly(uploadsEnabled),
    ensureSession,
    signIn,
    signOut,
  }
}
