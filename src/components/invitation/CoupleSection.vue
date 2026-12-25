<script setup>
import PersonCard from './PersonCard.vue'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'

defineProps({
  groom: { type: Object, required: true },
  bride: { type: Object, required: true },
})
</script>

<template>
  <section class="surface-ivory px-6 pt-10 pb-16 sm:pb-24" aria-label="The bride and groom">
    <div class="mx-auto grid max-w-4xl items-start gap-10 md:grid-cols-[1fr_auto_1fr] md:gap-6">
      <PersonCard :person="groom" />

      <div class="flex flex-col items-center justify-center self-center" data-reveal="zoom" aria-hidden="true">
        <OrnamentDivider variant="simple" class="w-40 text-gold-500 md:hidden" />
        <p class="my-1 font-script text-5xl text-gold-600">weds</p>
        <OrnamentDivider variant="simple" class="w-40 text-gold-500 md:hidden" />
      </div>

      <PersonCard :person="bride" />
    </div>
  </section>
</template>
