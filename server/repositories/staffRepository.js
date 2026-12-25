import { createHash, randomBytes } from 'node:crypto'

export const STAFF_ROLES = Object.freeze(['admin', 'editor'])

/** Sessions last a week and are extended while the person keeps working. */
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000
const SESSION_REFRESH_AFTER_MS = 60 * 60 * 1000

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

/** A `staff` row as the rest of the server uses it. */
function toMember(row, { withPasswordHash = false } = {}) {
  const member = {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at ?? null,
  }
  if (withPasswordHash) member.passwordHash = row.password_hash
  return member
}

/** What the admin app may know about a staff member (never the password hash). */
export function toStaffProfile(staff) {
  return { id: staff.id, email: staff.email, name: staff.name, role: staff.role }
}

/** @param {{ sql: import('postgres').Sql, schema: string }} db  the result of connectToDatabase */
export function createStaffRepository({ sql, schema }) {
  const staff = sql(`${schema}.staff`)
  const sessions = sql(`${schema}.sessions`)

  return {
    /** Includes the password hash, for checking a sign-in. */
    async findByEmail(email) {
      const [row] = await sql`select * from ${staff} where email = ${normalizeEmail(email)}`
      return row ? toMember(row, { withPasswordHash: true }) : null
    },

    async list() {
      const rows = await sql`select * from ${staff} order by created_at`
      return rows.map((row) => toMember(row))
    },

    async create({ email, name, role, passwordHash }) {
      if (!STAFF_ROLES.includes(role)) throw new Error(`Role must be one of: ${STAFF_ROLES.join(', ')}.`)
      const now = new Date()
      const [row] = await sql`
        insert into ${staff} ${sql({
          email: normalizeEmail(email),
          name: name.trim(),
          role,
          password_hash: passwordHash,
          active: true,
          created_at: now,
          updated_at: now,
        })}
        returning *`
      return toMember(row)
    },

    /** Changing a password or disabling an account also signs that person out everywhere. */
    async setPassword(staffId, passwordHash) {
      await sql`update ${staff} set password_hash = ${passwordHash}, updated_at = ${new Date()} where id = ${staffId}`
      await sql`delete from ${sessions} where staff_id = ${staffId}`
    },

    async setActive(staffId, active) {
      await sql`update ${staff} set active = ${active}, updated_at = ${new Date()} where id = ${staffId}`
      if (!active) await sql`delete from ${sessions} where staff_id = ${staffId}`
    },

    async recordLogin(staffId) {
      await sql`update ${staff} set last_login_at = ${new Date()} where id = ${staffId}`
    },

    /**
     * Starts a session and returns its token. Only a hash of the token is stored,
     * so a copy of the database cannot be used to sign in.
     */
    async createSession(staffId, { userAgent = '' } = {}) {
      const token = randomBytes(32).toString('base64url')
      const now = new Date()
      // Expired sessions are useless; clearing them here keeps the table small.
      await sql`delete from ${sessions} where expires_at <= ${now}`
      await sql`
        insert into ${sessions} ${sql({
          id: hashToken(token),
          staff_id: staffId,
          user_agent: String(userAgent ?? '').slice(0, 300),
          created_at: now,
          last_seen_at: now,
          expires_at: new Date(now.getTime() + SESSION_LIFETIME_MS),
        })}`
      return token
    },

    /**
     * The signed-in staff member for a session token, or null.
     * `refreshed` is true when the expiry was pushed forward (the cookie should be re-sent).
     */
    async findSession(token) {
      if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null
      const now = Date.now()
      const [row] = await sql`
        select m.*, s.id as session_id, s.last_seen_at as session_last_seen_at
        from ${sessions} s join ${staff} m on m.id = s.staff_id
        where s.id = ${hashToken(token)} and s.expires_at > ${new Date(now)} and m.active`
      if (!row) return null

      let refreshed = false
      if (now - row.session_last_seen_at.getTime() > SESSION_REFRESH_AFTER_MS) {
        await sql`
          update ${sessions} set last_seen_at = ${new Date(now)}, expires_at = ${new Date(now + SESSION_LIFETIME_MS)}
          where id = ${row.session_id}`
        refreshed = true
      }
      return { staff: toMember(row), refreshed }
    },

    async deleteSession(token) {
      if (typeof token !== 'string') return
      await sql`delete from ${sessions} where id = ${hashToken(token)}`
    },
  }
}

const RECORD_ID_PATTERN = /^(?:[a-f0-9]{24}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i

/**
 * A record id from a URL, or null when it cannot be one: a UUID, or a 24-character MongoDB id
 * kept by records imported from the earlier MongoDB version.
 */
export function toRecordId(value) {
  return typeof value === 'string' && RECORD_ID_PATTERN.test(value) ? value.toLowerCase() : null
}
