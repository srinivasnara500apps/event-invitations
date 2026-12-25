<script setup>
import TextField from '../fields/TextField.vue'
import ImageField from '../fields/ImageField.vue'

/** The groom's or the bride's details. */
defineProps({
  /** "content.groom" or "content.bride" */
  base: { type: String, required: true },
  who: { type: String, required: true },
  prefixHint: { type: String, default: '' },
  relationHint: { type: String, default: '' },
})
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-[9rem_1fr]">
      <TextField :path="`${base}.prefix`" label="Prefix" :hint="prefixHint" />
      <TextField :path="`${base}.displayName`" label="Name on the invitation" required :hint="`The ${who}'s name, large.`" />
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField :path="`${base}.fullName`" label="Full name" />
      <TextField :path="`${base}.nameTelugu`" label="Name in Telugu" lang="te" />
      <TextField :path="`${base}.qualification`" label="Qualification" hint="e.g. B.Tech, M.S." />
      <TextField :path="`${base}.profession`" label="Profession" hint="e.g. Software Engineer, Hyderabad" />
      <TextField :path="`${base}.relation`" label="Relation" :hint="relationHint" />
      <TextField :path="`${base}.hometown`" label="Hometown" />
      <TextField :path="`${base}.parents.father`" label="Father" hint="e.g. Sri Ramachandra Rao" />
      <TextField :path="`${base}.parents.mother`" label="Mother" hint="e.g. Smt. Padmavathi" />
    </div>
    <TextField :path="`${base}.grandparents`" label="Grandparents" />
    <ImageField :path="`${base}.photo.src`" :label="`Photo of the ${who}`" :name="`photo of the ${who}`" />
    <TextField
      :path="`${base}.photo.alt`"
      label="Photo description"
      hint="Read aloud by screen readers, e.g. “Portrait of the bride in a pattu saree”."
    />
  </div>
</template>
