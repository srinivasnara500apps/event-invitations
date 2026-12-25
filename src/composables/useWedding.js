import { onScopeDispose, ref, shallowRef, toValue, watch } from 'vue'
import { getWeddingBySlug, getWeddingPreview } from '@/services/weddingService'

/**
 * Loads data for a (reactive) key and tracks loading / error state.
 * A new key cancels the previous request, and leaving the page cancels the one in flight.
 */
function useCancellableLoad(keySource, load) {
  const data = shallowRef(null)
  const error = shallowRef(null)
  const isLoading = ref(true)
  let controller = null

  watch(
    () => toValue(keySource),
    async (key) => {
      controller?.abort()
      const current = (controller = new AbortController())
      isLoading.value = true
      error.value = null

      try {
        const result = await load(key, { signal: current.signal })
        if (!current.signal.aborted) data.value = result
      } catch (err) {
        if (current.signal.aborted) return
        data.value = null
        error.value = err
        if (err?.name !== 'WeddingNotFoundError') console.error('[invitation] Failed to load wedding:', err)
      } finally {
        if (!current.signal.aborted) isLoading.value = false
      }
    },
    { immediate: true },
  )

  onScopeDispose(() => controller?.abort())

  return { data, error, isLoading }
}

/** A published wedding by its public link. */
export function useWedding(slugSource) {
  const { data, error, isLoading } = useCancellableLoad(slugSource, getWeddingBySlug)
  return { wedding: data, error, isLoading }
}

/** A wedding through the client's private preview link: `{ status, wedding }`. */
export function useWeddingPreview(tokenSource) {
  const { data, error, isLoading } = useCancellableLoad(tokenSource, getWeddingPreview)
  return { preview: data, error, isLoading }
}
