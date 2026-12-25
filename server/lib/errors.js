/**
 * An error with a meaning for the client: an HTTP status, a stable code the admin app can act on,
 * a message a person can read, and optional details (e.g. the fields that failed validation).
 */
export class AppError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const notFound = (message = 'This wedding no longer exists.') => new AppError(404, 'NOT_FOUND', message)

export function validationFailed(fields) {
  return new AppError(422, 'VALIDATION_FAILED', 'Some fields need attention.', { fields })
}
