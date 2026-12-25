import { reactive } from 'vue'

/** Short confirmations ("Saved", "Link copied") shown in the corner of the admin panel. */
export const toasts = reactive([])
const MAX_VISIBLE = 3
const timers = new Map()
let nextId = 1

export function toast(message, { tone = 'success', duration = 3500 } = {}) {
  // Saving three times in a row shows one "Changes saved", not three.
  for (const existing of toasts.filter((t) => t.message === message && t.tone === tone)) dismissToast(existing.id)
  const id = nextId++
  toasts.push({ id, message, tone })
  while (toasts.length > MAX_VISIBLE) dismissToast(toasts[0].id)
  timers.set(id, setTimeout(() => dismissToast(id), duration))
}

export function dismissToast(id) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  const index = toasts.findIndex((t) => t.id === id)
  if (index !== -1) toasts.splice(index, 1)
}
