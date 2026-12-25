import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)

/**
 * scrypt with N=2^15, r=8, p=3: one of OWASP's recommended settings. It needs 32 MiB per hash instead
 * of the 128 MiB of N=2^17, which matters on small hosting plans.
 * The parameters are stored with each hash, so they can be raised later without breaking old passwords.
 */
const PARAMS = Object.freeze({ N: 2 ** 15, r: 8, p: 3 })
const KEY_LENGTH = 64

export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 200

function maxmemFor({ N, r }) {
  return 128 * N * r * 2
}

/** Returns a problem description, or '' when the password is acceptable. */
export function checkPasswordStrength(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (password.length > PASSWORD_MAX_LENGTH) return `Use at most ${PASSWORD_MAX_LENGTH} characters.`
  if (new Set(password).size < 4) return 'Use a less repetitive password.'
  return ''
}

/** "scrypt$N$r$p$salt$hash" (salt and hash in base64url). */
export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH, { ...PARAMS, maxmem: maxmemFor(PARAMS) })
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64url'), key.toString('base64url')].join('$')
}

export async function verifyPassword(password, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : []
  if (parts.length !== 6 || parts[0] !== 'scrypt' || typeof password !== 'string') return false
  const [N, r, p] = parts.slice(1, 4).map(Number)
  const salt = Buffer.from(parts[4], 'base64url')
  const expected = Buffer.from(parts[5], 'base64url')
  try {
    const key = await scryptAsync(password.normalize('NFKC'), salt, expected.length, { N, r, p, maxmem: maxmemFor({ N, r }) })
    return timingSafeEqual(key, expected)
  } catch {
    return false
  }
}

/** A real hash of a random password, checked when an email is unknown so both paths take the same time. */
let decoyHash = null
export async function verifyAgainstDecoy(password) {
  decoyHash ??= await hashPassword(randomBytes(24).toString('base64url'))
  await verifyPassword(password, decoyHash)
  return false
}
