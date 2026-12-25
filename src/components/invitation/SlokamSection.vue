<script setup>
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'
import TempleBorder from '@/components/ui/TempleBorder.vue'

defineProps({
  slokam: { type: Object, required: true },
})
</script>

<template>
  <section class="surface-maroon relative" aria-labelledby="slokam-title">
    <TempleBorder />
    <div class="mx-auto max-w-xl px-6 py-16 text-center sm:py-20">
      <h2 id="slokam-title" class="font-display text-[0.7rem] font-semibold tracking-[0.35em] text-gold-300 uppercase" data-reveal="fade">
        {{ slokam.title }}
      </h2>
      <OrnamentDivider class="mx-auto mt-3 text-gold-400" variant="simple" data-reveal="fade" />

      <blockquote class="mt-6">
        <p lang="te" class="text-gold-foil text-[1.35rem] leading-[2.1] sm:text-2xl" data-reveal="fade-up">
          <template v-for="(line, i) in slokam.telugu" :key="i">
            <span class="block">{{ line }}</span>
          </template>
        </p>
        <p class="mt-5 text-base text-gold-200/85 italic" data-reveal="fade-up" data-reveal-delay="0.1">
          <template v-for="(line, i) in slokam.transliteration" :key="i">
            <span class="block">{{ line }}</span>
          </template>
        </p>
      </blockquote>

      <p class="mx-auto mt-6 max-w-md text-[1.05rem] leading-relaxed text-gold-100/90" data-reveal="fade-up" data-reveal-delay="0.15">
        {{ slokam.meaning }}
      </p>
    </div>
    <TempleBorder flip />
  </section>
</template>
