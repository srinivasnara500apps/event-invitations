const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** One-off check, for code paths that decide how to animate at the moment they run. */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

export const motionQueries = Object.freeze({
  reduce: REDUCED_MOTION_QUERY,
  allow: '(prefers-reduced-motion: no-preference)',
})

/** Random float in [min, max). */
export function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}
