<script setup>
import { computed } from 'vue'
import { getDateParts } from '@/utils/date'
import { buildGoogleCalendarUrl } from '@/utils/links'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import TempleBorder from '@/components/ui/TempleBorder.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = defineProps({
  muhurtham: { type: Object, required: true },
  timeZone: { type: String, required: true },
  timeZoneLabel: { type: String, default: '' },
  locale: { type: String, default: 'en-IN' },
  /** Used for the calendar entry. */
  eventTitle: { type: String, required: true },
  eventLocation: { type: String, default: '' },
  /** Wording for the event type (src/config/eventThemes.js). */
  eyebrow: { type: String, default: 'The Auspicious Moment' },
  ritualLabel: { type: String, default: 'Ceremony' },
})

const parts = computed(() => getDateParts(props.muhurtham.datetime, { timeZone: props.timeZone, locale: props.locale }))

const details = computed(() =>
  [
    { label: 'Lagnam', value: props.muhurtham.lagnam },
    { label: 'Samvatsaram', value: props.muhurtham.samvatsaram },
    { label: props.ritualLabel, value: props.muhurtham.ritual },
  ].filter((item) => item.value),
)

const calendarUrl = computed(() =>
  buildGoogleCalendarUrl({
    title: props.eventTitle,
    start: props.muhurtham.datetime,
    durationMinutes: props.muhurtham.durationMinutes,
    details: [
      `${props.muhurtham.label}: ${parts.value?.time ?? ''} ${props.timeZoneLabel}`.trim(),
      props.muhurtham.ritual,
      props.muhurtham.note,
    ]
      .filter(Boolean)
      .join('\n'),
    location: props.eventLocation,
  }),
)
</script>

<template>
  <section class="surface-maroon" aria-labelledby="muhurtham-title">
    <TempleBorder />
    <div class="mx-auto max-w-xl px-6 py-16 text-center sm:py-20">
      <SectionHeading
        heading-id="muhurtham-title"
        tone="dark"
        :telugu="muhurtham.labelTelugu"
        :eyebrow="eyebrow"
        :title="muhurtham.label"
      />

      <div v-if="parts" class="mt-10 flex items-center justify-center gap-3 sm:gap-5" data-reveal="zoom">
        <span class="date-rule">{{ parts.weekday }}</span>
        <span class="text-gold-foil font-display text-[4.5rem] leading-none font-semibold sm:text-8xl">{{ parts.day }}</span>
        <span class="date-rule">{{ parts.month }}<br />{{ parts.year }}</span>
      </div>

      <p v-if="parts" class="mt-6 font-display text-2xl font-semibold tracking-wide text-gold-100" data-reveal="fade-up">
        <time :datetime="muhurtham.datetime">{{ parts.time }}</time>
        <span v-if="timeZoneLabel" class="ml-1 text-sm text-gold-300">{{ timeZoneLabel }}</span>
      </p>

      <dl v-if="details.length" class="mx-auto mt-6 grid max-w-sm gap-3" data-reveal="fade-up">
        <div v-for="item in details" :key="item.label" class="border-b border-gold-500/25 pb-3 last:border-0">
          <dt class="font-display text-[0.62rem] tracking-[0.3em] text-gold-300/80 uppercase">{{ item.label }}</dt>
          <dd class="text-lg text-gold-100">{{ item.value }}</dd>
        </div>
      </dl>

      <figure v-if="muhurtham.mantra" class="mantra mt-10" data-reveal="fade-up">
        <blockquote lang="te" class="text-gold-foil text-xl leading-[2] sm:text-2xl">
          <span v-for="(line, i) in muhurtham.mantra.telugu" :key="i" class="block">{{ line }}</span>
        </blockquote>
        <figcaption class="mt-4 text-base text-gold-100/85 italic">{{ muhurtham.mantra.meaning }}</figcaption>
      </figure>

      <p v-if="muhurtham.note" class="mx-auto mt-8 max-w-sm text-base text-gold-100/85" data-reveal="fade-up">{{ muhurtham.note }}</p>

      <a
        v-if="calendarUrl"
        :href="calendarUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-on-maroon mt-8"
        data-reveal="fade-up"
      >
        <BaseIcon name="calendar" :size="18" />
        Add to Calendar
      </a>
    </div>
    <TempleBorder flip />
  </section>
</template>

<style scoped>
.date-rule {
  width: 6.25rem;
  padding: 0.55rem 0;
  border-block: 1px solid rgb(212 175 95 / 0.6);
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--color-gold-200);
}

.mantra {
  position: relative;
  padding: 1.75rem 1.25rem;
  border: 1px solid rgb(212 175 95 / 0.4);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--color-maroon-950) 35%, transparent);
}

.btn-on-maroon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 3rem;
  padding: 0.7rem 1.5rem;
  border: 1px solid var(--color-gold-400);
  border-radius: 999px;
  color: var(--color-gold-100);
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  transition: background-color 200ms;
}

.btn-on-maroon:hover {
  background: rgb(212 175 95 / 0.15);
}
</style>
