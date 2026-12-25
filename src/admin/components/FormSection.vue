<script setup>
/** One card of the editor, reachable from the section list by its id. */
defineProps({
  id: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>

<template>
  <section :id="id" class="adm-card scroll-mt-44 p-4 sm:p-6 lg:scroll-mt-32" :aria-labelledby="`${id}-title`">
    <header class="mb-5">
      <h2 :id="`${id}-title`" class="text-[1.1rem] font-bold">{{ title }}</h2>
      <p v-if="description" class="adm-muted mt-1 text-[0.9rem]">{{ description }}</p>
    </header>
    <div class="space-y-5">
      <slot />
    </div>
  </section>
</template>
