import { isBlank } from './blank.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * The value with everything blank removed, the way the server will store it. Comparing compacted
 * values tells whether the form really changed: typing a letter and deleting it again is not a change,
 * and neither is adding an empty row.
 */
export function compact(value) {
  if (Array.isArray(value)) {
    // A row holding nothing but its id is an untouched new row.
    const items = value
      .map(compact)
      .filter((item) => item !== undefined && !(isObject(item) && Object.keys(item).every((key) => key === 'id')))
    return items.length ? items : undefined
  }
  if (isObject(value)) {
    const out = {}
    for (const [key, item] of Object.entries(value)) {
      const clean = compact(item)
      if (clean !== undefined) out[key] = clean
    }
    return Object.keys(out).length ? out : undefined
  }
  return isBlank(value) ? undefined : value
}
