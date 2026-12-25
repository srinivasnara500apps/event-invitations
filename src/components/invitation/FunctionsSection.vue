<script setup>
import { computed } from 'vue'
import { formatShortDate, formatTime } from '@/utils/date'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = defineProps({
  functions: { type: Array, required: true },
  timeZone: { type: String, required: true },
  timeZoneLabel: { type: String, default: '' },
  locale: { type: String, default: 'en-IN' },
  /** Wording for the event type (src/config/eventThemes.js). */
  theme: { type: Object, required: true },
})

// Must match FUNCTION_ICONS in server/lib/weddingContent.js.
const KNOWN_ICONS = ['turmeric', 'henna', 'umbrella', 'kalash', 'diya', 'cake', 'gift', 'bell', 'home']

const items = computed(() =>
  props.functions.map((fn) => {
    const options = { timeZone: props.timeZone, locale: props.locale }
    const start = formatTime(fn.start, options)
    const end = fn.end ? formatTime(fn.end, options) : ''
    return {
      ...fn,
      icon: KNOWN_ICONS.includes(fn.icon) ? fn.icon : 'diya',
      dateLabel: formatShortDate(fn.start, options),
      timeLabel: end ? `${start} – ${end}` : start,
    }
  }),
)
</script>

<template>
  <section class="surface-ivory px-5 py-16 sm:py-24" aria-labelledby="functions-title">
    <div class="mx-auto max-w-2xl">
      <SectionHeading
        heading-id="functions-title"
        :telugu="theme.functionsTelugu"
        :eyebrow="theme.functionsEyebrow"
        :title="theme.functionsTitle"
      />

      <ol class="timeline mt-12">
        <li v-for="fn in items" :key="fn.id" class="timeline__item" data-reveal="fade-up">
          <span class="timeline__icon" :class="{ 'is-highlight': fn.highlight }" aria-hidden="true">
            <BaseIcon :name="fn.icon" :size="22" :stroke-width="1.4" />
          </span>

          <article class="timeline__card" :class="{ 'is-highlight': fn.highlight }">
            <p class="font-display text-[0.65rem] font-semibold tracking-[0.25em] text-gold-600 uppercase">
              <time :datetime="fn.start">{{ fn.dateLabel }}</time>
            </p>
            <h3 class="mt-1 font-display text-lg leading-snug font-semibold text-maroon-700 sm:text-xl">{{ fn.name }}</h3>
            <p v-if="fn.nameTelugu" lang="te" class="text-base text-maroon-600">{{ fn.nameTelugu }}</p>

            <p class="mt-2 flex items-center gap-2 text-base font-semibold text-ink">
              <BaseIcon name="clock" :size="16" class="text-gold-600" />
              {{ fn.timeLabel }} <span v-if="timeZoneLabel" class="text-sm font-normal text-ink-soft">{{ timeZoneLabel }}</span>
            </p>
            <p v-if="fn.venue" class="mt-1 flex items-start gap-2 text-base text-ink-soft">
              <BaseIcon name="map-pin" :size="16" class="mt-1 text-gold-600" />
              <span>{{ fn.venue }}</span>
            </p>
            <p v-if="fn.description" class="mt-3 text-base leading-relaxed text-ink-soft">{{ fn.description }}</p>
            <p v-if="fn.dressCode" class="mt-3">
              <span class="inline-block rounded-full border border-gold-400/60 bg-gold-100/60 px-3 py-1 text-xs tracking-wide text-gold-700">
                Attire · {{ fn.dressCode }}
              </span>
            </p>
          </article>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.timeline {
  position: relative;
  display: grid;
  gap: 1.5rem;
}

/* Vertical gold thread connecting the ceremonies. */
.timeline::before {
  content: '';
  position: absolute;
  top: 1.5rem;
  bottom: 1.5rem;
  left: 1.5rem;
  width: 1px;
  background: linear-gradient(180deg, transparent, rgb(184 137 59 / 0.6) 8%, rgb(184 137 59 / 0.6) 92%, transparent);
}

.timeline__item {
  position: relative;
  display: grid;
  grid-template-columns: 3rem 1fr;
  gap: 1rem;
  align-items: start;
}

.timeline__icon {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  border: 1px solid rgb(184 137 59 / 0.7);
  background: var(--color-ivory-50);
  color: var(--color-maroon-600);
  box-shadow: 0 0 0 4px var(--color-ivory-100);
}

.timeline__icon.is-highlight {
  background: linear-gradient(180deg, var(--color-maroon-500), var(--color-maroon-700));
  color: var(--color-gold-200);
  border-color: var(--color-gold-400);
}

.timeline__card {
  padding: 1.15rem 1.25rem 1.25rem;
  border-radius: 1rem;
  border: 1px solid rgb(184 137 59 / 0.35);
  background: rgb(255 253 248 / 0.85);
  box-shadow: 0 14px 30px -22px color-mix(in srgb, var(--color-maroon-800) 45%, transparent);
}

.timeline__card.is-highlight {
  border-color: color-mix(in srgb, var(--color-maroon-500) 55%, transparent);
  box-shadow:
    inset 0 0 0 1px rgb(212 175 95 / 0.5),
    0 18px 34px -20px color-mix(in srgb, var(--color-maroon-800) 60%, transparent);
}
</style>
