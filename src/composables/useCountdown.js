import { computed, onScopeDispose, ref, toValue, watch } from 'vue'
import { toDate } from '@/utils/date'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * Live countdown to a date. Ticks on whole-second boundaries and stops once the moment arrives.
 */
export function useCountdown(targetSource) {
  const now = ref(Date.now())
  let timer = 0

  const target = computed(() => toDate(toValue(targetSource))?.getTime() ?? null)
  const remaining = computed(() => (target.value === null ? 0 : Math.max(0, target.value - now.value)))
  const isComplete = computed(() => target.value !== null && remaining.value === 0)

  const parts = computed(() => {
    const ms = remaining.value
    return {
      days: Math.floor(ms / DAY),
      hours: Math.floor((ms % DAY) / HOUR),
      minutes: Math.floor((ms % HOUR) / MINUTE),
      seconds: Math.floor((ms % MINUTE) / SECOND),
    }
  })

  function stop() {
    clearTimeout(timer)
    timer = 0
  }

  function schedule() {
    stop()
    now.value = Date.now()
    if (target.value === null || isComplete.value) return
    // Align to the next whole second so the display never skips or double-counts.
    timer = setTimeout(schedule, SECOND - (Date.now() % SECOND) + 5)
  }

  watch(target, schedule, { immediate: true })
  onScopeDispose(stop)

  return { parts, isComplete, remaining }
}
