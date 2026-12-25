import { useAdminSession } from './session'

/** Only addresses inside the admin panel may be used as the page to return to after signing in. */
export function safeAdminRedirect(value) {
  return typeof value === 'string' && /^\/admin(?:[/?#]|$)/.test(value) ? value : '/admin'
}

/** Signed-out staff go to the sign-in page; signed-in staff skip it. */
export async function guardAdminRoute(to) {
  const { ensureSession } = useAdminSession()
  let staff = null
  try {
    staff = await ensureSession()
  } catch {
    // Server unreachable: show the sign-in page, which reports the problem when used.
    staff = null
  }

  const isLogin = to.name === 'admin-login'
  if (!staff && !isLogin) {
    return { name: 'admin-login', query: to.fullPath === '/admin' ? {} : { redirect: to.fullPath } }
  }
  if (staff && isLogin) return safeAdminRedirect(to.query.redirect)
  return true
}
