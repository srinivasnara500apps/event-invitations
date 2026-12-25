<script setup>
/** Label, hint and error message around one form control. */
defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
  required: { type: Boolean, default: false },
})
</script>

<template>
  <div class="adm-field">
    <label v-if="label" :for="id" class="adm-label">
      {{ label }}<span v-if="required" class="adm-required" aria-hidden="true">*</span>
    </label>
    <slot />
    <p v-if="error" :id="`${id}-error`" class="adm-error">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="adm-hint">{{ hint }}</p>
  </div>
</template>
