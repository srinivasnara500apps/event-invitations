import { createHash, randomBytes } from 'node:crypto'
import { ObjectId } from 'mongodb'
import { COLLECTIONS } from '../db.js'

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

/** What the admin app may know about a staff member (never the password hash). */
export function toStaffProfile(staff) {
  return { id: staff._id.toHexString(), email: staff.email, name: staff.name, role: staff.role }
}

export function createStaffRepository(db) {
  const staff = db.collection(COLLECTIONS.staff)
  const sessions = db.collection(COLLECTIONS.sessions)

  return {
    findByEmail(email) {
      return staff.findOne({ email: normalizeEmail(email) })
    },

    list() {
      return staff.find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: 1 }).toArray()
    },

    async create({ email, name, role, passwordHash }) {
      if (!STAFF_ROLES.includes(role)) throw new Error(`Role must be one of: ${STAFF_ROLES.join(', ')}.`)
      const now = new Date()
      const record = { email: normalizeEmail(email), name: name.trim(), role, passwordHash, active: true, createdAt: now, updatedAt: now }
      const { insertedId } = await staff.insertOne(record)
      return { ...record, _id: insertedId }
    },

    /** Changing a password or disabling an account also signs that person out everywhere. */
    async setPassword(staffId, passwordHash) {
      await staff.updateOne({ _id: staffId }, { $set: { passwordHash, updatedAt: new Date() } })
      await sessions.deleteMany({ staffId })
    },

    async setActive(staffId, active) {
      await staff.updateOne({ _id: staffId }, { $set: { active, updatedAt: new Date() } })
      if (!active) await sessions.deleteMany({ staffId })
    },

    recordLogin(staffId) {
      return staff.updateOne({ _id: staffId }, { $set: { lastLoginAt: new Date() } })
    },

    /**
     * Starts a session and returns its token. Only a hash of the token is stored,
     * so a copy of the database cannot be used to sign in.
     */
    async createSession(staffId, { userAgent = '' } = {}) {
      const token = randomBytes(32).toString('base64url')
      const now = new Date()
      await sessions.insertOne({
        _id: hashToken(token),
        staffId,
        userAgent: String(userAgent).slice(0, 300),
        createdAt: now,
        lastSeenAt: now,
        expiresAt: new Date(now.getTime() + SESSION_LIFETIME_MS),
      })
      return token
    },

    /**
     * The signed-in staff member for a session token, or null.
     * `refreshed` is true when the expiry was pushed forward (the cookie should be re-sent).
     */
    async findSession(token) {
      if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null
      const session = await sessions.findOne({ _id: hashToken(token) })
      const now = Date.now()
      if (!session || session.expiresAt.getTime() <= now) return null

      const member = await staff.findOne({ _id: session.staffId, active: true }, { projection: { passwordHash: 0 } })
      if (!member) return null

      let refreshed = false
      if (now - session.lastSeenAt.getTime() > SESSION_REFRESH_AFTER_MS) {
        await sessions.updateOne(
          { _id: session._id },
          { $set: { lastSeenAt: new Date(now), expiresAt: new Date(now + SESSION_LIFETIME_MS) } },
        )
        refreshed = true
      }
      return { staff: member, refreshed }
    },

    deleteSession(token) {
      if (typeof token !== 'string') return null
      return sessions.deleteOne({ _id: hashToken(token) })
    },
  }
}

export function toObjectId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value) ? new ObjectId(value) : null
}
