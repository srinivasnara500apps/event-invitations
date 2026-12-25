<script setup>
import { computed } from 'vue'
import SafeImage from '@/components/ui/SafeImage.vue'

const props = defineProps({
  person: { type: Object, required: true },
})

const parentsLine = computed(() => [props.person.parents?.father, props.person.parents?.mother].filter(Boolean).join(' & '))
const roleLabel = computed(() => (props.person.role === 'bride' ? 'The Bride' : 'The Groom'))
</script>

<template>
  <article class="flex flex-col items-center text-center" :aria-label="`${roleLabel}: ${person.fullName}`">
    <div class="portrait-arch" data-reveal="zoom">
      <SafeImage
        :src="person.photo?.src"
        :alt="person.photo?.alt || `Portrait of ${person.displayName}`"
        width="480"
        height="600"
        class="portrait-arch__image"
        img-class="h-full w-full object-cover"
      />
    </div>

    <p class="mt-5 font-display text-[0.65rem] font-semibold tracking-[0.35em] text-gold-600 uppercase" data-reveal="fade-up">
      {{ roleLabel }}
    </p>
    <h3 class="mt-1 font-script text-[2.6rem] leading-tight text-maroon-700 sm:text-5xl" data-reveal="fade-up">
      {{ person.displayName }}
    </h3>
    <p class="font-display text-[0.8rem] font-semibold tracking-[0.12em] text-ink uppercase" data-reveal="fade-up">
      {{ person.prefix }} {{ person.fullName }}
    </p>
    <p v-if="person.nameTelugu" lang="te" class="mt-1 text-lg text-maroon-600" data-reveal="fade-up">{{ person.nameTelugu }}</p>
    <p v-if="person.qualification || person.profession" class="mt-2 text-base text-ink-soft" data-reveal="fade-up">
      <span v-if="person.qualification" class="block font-semibold">{{ person.qualification }}</span>
      <span v-if="person.profession" class="block italic">{{ person.profession }}</span>
    </p>

    <div v-if="parentsLine" class="mt-4 max-w-xs" data-reveal="fade-up">
      <p class="font-display text-[0.65rem] tracking-[0.3em] text-gold-600 uppercase">{{ person.relation }}</p>
      <p class="mt-1 text-lg leading-snug font-semibold text-maroon-800">{{ parentsLine }}</p>
      <p v-if="person.hometown" class="text-sm text-ink-soft">{{ person.hometown }}</p>
      <p v-if="person.grandparents" class="mt-2 text-sm leading-snug text-ink-soft italic">{{ person.grandparents }}</p>
    </div>
  </article>
</template>

<style scoped>
/* Portrait framed like a temple mandapam arch with a double gold border. */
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
