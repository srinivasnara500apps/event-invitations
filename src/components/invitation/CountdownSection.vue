<script setup>
import { computed } from 'vue'
import { useCountdown } from '@/composables/useCountdown'
import { addMinutes } from '@/utils/date'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const props = defineProps({
  target: { type: String, required: true },
  durationMinutes: { type: Number, default: 120 },
  /** Wording for the event type (src/config/eventThemes.js). */
  theme: { type: Object, required: true },
})

const { parts, isComplete } = useCountdown(() => props.target)
// After the ceremony window closes, thank guests instead of showing zeros.
const ceremonyEnd = computed(() => addMinutes(props.target, props.durationMinutes))
const { isComplete: isCeremonyOver } = useCountdown(ceremonyEnd)

const pad = (value) => String(value).padStart(2, '0')

const units = computed(() => [
  { key: 'days', label: parts.value.days === 1 ? 'Day' : 'Days', value: String(parts.value.days) },
  { key: 'hours', label: 'Hours', value: pad(parts.value.hours) },
  { key: 'minutes', label: 'Minutes', value: pad(parts.value.minutes) },
  { key: 'seconds', label: 'Seconds', value: pad(parts.value.seconds) },
])
</script>

<template>
  <section class="bg-ivory-200 px-6 py-16 sm:py-20" aria-labelledby="countdown-title">
    <div class="mx-auto max-w-xl text-center">
      <SectionHeading heading-id="countdown-title" :eyebrow="theme.countdownEyebrow" :title="theme.countdownTitle" />

      <div v-if="!isComplete" class="mt-10 grid grid-cols-4 gap-2.5 sm:gap-4" role="timer" aria-live="off" data-reveal="fade-up">
        <div v-for="unit in units" :key="unit.key" class="count-tile" :data-countdown-unit="unit.key">
          <span class="count-tile__value">{{ unit.value }}</span>
          <span class="count-tile__label">{{ unit.label }}</span>
        </div>
      </div>

      <div v-else class="mt-10 rounded-2xl border border-gold-500/50 bg-ivory-50 px-6 py-8" role="status" data-reveal="zoom">
        <p lang="te" class="text-2xl text-maroon-700">{{ theme.countdownArrivedTelugu }}</p>
        <p v-if="isCeremonyOver" class="mt-2 text-lg text-ink">{{ theme.countdownOver }}</p>
        <p v-else class="mt-2 text-lg text-ink">{{ theme.countdownArrived }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Each tile is shaped like a small temple window. */
.count-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  aspect-ratio: 3 / 4;
  padding: 0.75rem 0.25rem 0.5rem;
  border-radius: 999px 999px 10px 10px;
  border: 1px solid rgb(184 137 59 / 0.6);
  background: linear-gradient(180deg, var(--color-ivory-50), var(--color-ivory-100));
  box-shadow:
    inset 0 0 0 4px var(--color-ivory-50),
    inset 0 0 0 5px rgb(184 137 59 / 0.3),
    0 12px 24px -16px color-mix(in srgb, var(--color-maroon-800) 50%, transparent);
}

.count-tile__value {
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 8vw, 2.6rem);
  font-weight: 600;
  line-height: 1;
  color: var(--color-maroon-700);
  font-variant-numeric: tabular-nums;
}

.count-tile__label {
  margin-top: 0.45rem;
  font-family: var(--font-display);
  font-size: clamp(0.5rem, 2.4vw, 0.65rem);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-gold-600);
}
</style>
