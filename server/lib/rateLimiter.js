/**
 * Counts attempts per key (an IP address, an email) in a fixed time window.
 * Kept in memory: enough for one server process. With several instances, move this to a shared store.
 */
export function createRateLimiter({ max, windowMs, now = () => Date.now() }) {
  const buckets = new Map()

  function sweep(time) {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= time) buckets.delete(key)
  }

  function current(key) {
    const time = now()
    if (buckets.size > 10_000) sweep(time)
    const bucket = buckets.get(key)
    return bucket && bucket.resetAt > time ? bucket : null
  }

  return {
    /** Seconds until the key may try again, or 0 when it is not blocked. */
    blockedFor(key) {
      const bucket = current(key)
      return bucket && bucket.count >= max ? Math.ceil((bucket.resetAt - now()) / 1000) : 0
    },
    hit(key) {
      const bucket = current(key)
      if (bucket) bucket.count += 1
      else buckets.set(key, { count: 1, resetAt: now() + windowMs })
    },
    reset(key) {
      buckets.delete(key)
    },
  }
}
