<script setup>
import { computed, ref } from 'vue'
import { buildDirectionsUrl, buildMapEmbedUrl, buildMapSearchUrl } from '@/utils/links'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import CornerFlourish from '@/components/ui/CornerFlourish.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = defineProps({
  venue: { type: Object, required: true },
})

const directionsUrl = computed(() => buildDirectionsUrl(props.venue))
const mapUrl = computed(() => buildMapSearchUrl(props.venue))
const embedUrl = computed(() => (props.venue.showMapPreview === false ? '' : buildMapEmbedUrl(props.venue)))
const mapLoaded = ref(false)
</script>

<template>
  <section class="bg-ivory-200 px-5 py-16 sm:py-24" aria-labelledby="venue-title">
    <div class="mx-auto max-w-2xl">
      <SectionHeading heading-id="venue-title" telugu="వివాహ వేదిక" eyebrow="Celebrations venue" title="Venue" />

      <div class="frame-gold relative mt-10 overflow-hidden rounded-2xl bg-ivory-50 px-6 pt-10 pb-8 text-center" data-reveal="fade-up">
        <CornerFlourish position="top-left" class="text-gold-500/60" />
        <CornerFlourish position="top-right" class="text-gold-500/60" />

        <BaseIcon name="map-pin" :size="30" :stroke-width="1.3" class="mx-auto text-maroon-600" />
        <h3 class="mt-3 font-display text-xl leading-snug font-semibold text-maroon-700 sm:text-2xl">{{ venue.name }}</h3>
        <address class="mt-3 text-lg leading-relaxed text-ink not-italic">
          <span v-for="line in venue.addressLines" :key="line" class="block">{{ line }}</span>
        </address>
        <p v-if="venue.landmark" class="mt-2 text-base text-ink-soft italic">{{ venue.landmark }}</p>

        <div v-if="embedUrl" class="map-frame mt-6" :class="{ 'is-loaded': mapLoaded }">
          <iframe
            :src="embedUrl"
            :title="`Map showing ${venue.name}`"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
            @load="mapLoaded = true"
          />
          <span class="map-frame__placeholder" aria-hidden="true">Loading map…</span>
        </div>

        <div class="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a v-if="directionsUrl" :href="directionsUrl" target="_blank" rel="noopener noreferrer" class="btn-ceremonial w-full sm:w-auto" data-venue-directions>
            <BaseIcon name="navigation" :size="18" />
            Get Directions
          </a>
          <a v-if="mapUrl" :href="mapUrl" target="_blank" rel="noopener noreferrer" class="btn-outline-gold w-full sm:w-auto">
            <BaseIcon name="map-pin" :size="18" />
            Open in Maps
          </a>
        </div>

        <ul v-if="venue.notes?.length" class="mt-6 space-y-1 text-sm text-ink-soft">
          <li v-for="note in venue.notes" :key="note">{{ note }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.map-frame {
  position: relative;
  height: 15rem;
  overflow: hidden;
  border-radius: 0.9rem;
  border: 1px solid rgb(184 137 59 / 0.45);
  background: linear-gradient(135deg, var(--color-ivory-200), var(--color-gold-100));
}

.map-frame iframe {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  transition: opacity 500ms;
}

.map-frame.is-loaded iframe {
  opacity: 1;
}

.map-frame__placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: var(--font-display);
  font-size: 0.7rem;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--color-gold-600);
}
</style>
