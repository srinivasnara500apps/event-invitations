<script setup>
import SafeImage from '@/components/ui/SafeImage.vue'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'

/**
 * Who a non-wedding invitation is for, in place of the couple: the birthday person, the family moving
 * into their new home, the temple, or the honourees of another occasion. The photo is optional.
 */
defineProps({
  host: { type: Object, required: true },
  /** The occasion's name, shown above the name: "1st Birthday", "Gruhapravesam". */
  occasion: { type: String, default: '' },
})
</script>

<template>
  <section class="surface-ivory px-6 pt-10 pb-16 text-center sm:pb-24" :aria-label="occasion || host.displayName">
    <article class="mx-auto flex max-w-md flex-col items-center">
      <div v-if="host.photo?.src" class="portrait-arch" data-reveal="zoom">
        <SafeImage
          :src="host.photo.src"
          :alt="host.photo.alt || `Photo of ${host.displayName}`"
          width="480"
          height="600"
          class="portrait-arch__image"
          img-class="h-full w-full object-cover"
        />
      </div>
      <OrnamentDivider v-else class="mx-auto text-gold-500" data-reveal="fade" />

      <p v-if="occasion" class="mt-6 font-display text-[0.7rem] font-semibold tracking-[0.35em] text-gold-600 uppercase" data-reveal="fade-up">
        {{ occasion }}
      </p>
      <p v-if="host.titleTelugu" lang="te" class="text-lg text-maroon-600" data-reveal="fade-up">{{ host.titleTelugu }}</p>
      <h3 class="mt-1 font-script text-[2.8rem] leading-tight text-maroon-700 sm:text-6xl" data-reveal="fade-up">
        <span v-if="host.prefix" class="font-display text-[0.35em] font-semibold tracking-[0.1em] text-ink not-italic">{{ host.prefix }}</span>
        {{ host.displayName }}
      </h3>
      <p v-if="host.nameTelugu" lang="te" class="mt-1 text-xl text-maroon-600" data-reveal="fade-up">{{ host.nameTelugu }}</p>
      <p v-if="host.tagline" class="mt-2 text-lg text-ink-soft italic" data-reveal="fade-up">{{ host.tagline }}</p>

      <div v-if="host.family" class="mt-5 max-w-xs" data-reveal="fade-up">
        <p v-if="host.relation" class="font-display text-[0.65rem] tracking-[0.3em] text-gold-600 uppercase">{{ host.relation }}</p>
        <p class="mt-1 text-lg leading-snug font-semibold text-maroon-800">{{ host.family }}</p>
      </div>

      <p v-if="host.about" class="mt-6 text-lg leading-relaxed text-ink-soft" data-reveal="fade-up">{{ host.about }}</p>
    </article>
  </section>
</template>

<style scoped>
/* Photo framed like a temple mandapam arch with a double gold border (as the couple's portraits). */
.portrait-arch {
  position: relative;
  width: min(62vw, 15rem);
  aspect-ratio: 4 / 5;
  padding: 6px;
  border-radius: 999px 999px 14px 14px;
  background: linear-gradient(160deg, #f3dc9b, #b8893b 45%, #8a6224 70%, #e4c989);
  box-shadow: 0 18px 40px -18px color-mix(in srgb, var(--color-maroon-800) 55%, transparent);
}

.portrait-arch::after {
  content: '';
  position: absolute;
  inset: -9px;
  border: 1px solid rgb(184 137 59 / 0.55);
  border-radius: 999px 999px 18px 18px;
  pointer-events: none;
}

.portrait-arch__image {
  width: 100%;
  height: 100%;
  border-radius: 999px 999px 10px 10px;
  background: var(--color-ivory-200);
}
</style>
