<script setup>
defineProps({
  invitation: { type: Object, required: true },
})
</script>

<template>
  <section class="surface-ivory px-6 pt-16 pb-4 text-center sm:pt-20" aria-labelledby="invitation-title">
    <div class="mx-auto max-w-xl">
      <p lang="te" class="text-gold-foil text-5xl leading-[1.6] sm:text-6xl" data-reveal="zoom">{{ invitation.titleTelugu }}</p>
      <h2
        id="invitation-title"
        class="mt-1 font-display text-sm font-semibold tracking-[0.4em] text-maroon-700 uppercase"
        data-reveal="fade-up"
      >
        {{ invitation.title }}
      </h2>
      <p class="mx-auto mt-6 max-w-md text-lg leading-relaxed text-ink-soft italic" data-reveal="fade-up" data-reveal-delay="0.1">
        {{ invitation.intro }}
      </p>
    </div>
  </section>
</template>
