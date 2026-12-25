/** Same meaning as on the server: nothing entered (empty text, false, empty lists, objects of blanks). */
export function isBlank(value) {
  if (value === undefined || value === null || value === '' || value === false) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.every(isBlank)
  if (typeof value === 'object') return Object.values(value).every(isBlank)
  return false
}
