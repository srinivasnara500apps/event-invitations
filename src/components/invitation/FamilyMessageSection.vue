<script setup>
import SectionHeading from '@/components/ui/SectionHeading.vue'
import CornerFlourish from '@/components/ui/CornerFlourish.vue'

defineProps({
  familyMessage: { type: Object, required: true },
})
</script>

<template>
  <section class="surface-ivory px-5 py-16 sm:py-24" aria-labelledby="family-title">
    <div class="mx-auto max-w-2xl">
      <SectionHeading heading-id="family-title" :telugu="familyMessage.headingTelugu" eyebrow="An invitation from our families" :title="familyMessage.heading" />

      <div class="frame-gold relative mt-10 rounded-2xl bg-ivory-50 px-6 py-10 text-center sm:px-10" data-reveal="fade-up">
        <CornerFlourish position="top-left" class="text-gold-500/60" />
        <CornerFlourish position="top-right" class="text-gold-500/60" />
        <CornerFlourish position="bottom-left" class="text-gold-500/60" />
        <CornerFlourish position="bottom-right" class="text-gold-500/60" />

        <p class="mx-auto max-w-md text-xl leading-relaxed text-ink italic">“{{ familyMessage.message }}”</p>

        <div v-if="familyMessage.hosts?.length" class="mt-10 grid gap-8 sm:grid-cols-2">
          <div v-for="host in familyMessage.hosts" :key="host.side" data-reveal="fade-up">
            <p class="font-display text-[0.65rem] font-semibold tracking-[0.3em] text-gold-600 uppercase">{{ host.side }}</p>
            <p v-for="name in host.names" :key="name" class="mt-1 text-lg leading-snug font-semibold text-maroon-800">{{ name }}</p>
            <p v-if="host.place" class="text-sm text-ink-soft">{{ host.place }}</p>
          </div>
        </div>

        <p v-if="familyMessage.compliments" class="mt-10 text-base text-ink-soft italic">{{ familyMessage.compliments }}</p>
      </div>
    </div>
  </section>
</template>
