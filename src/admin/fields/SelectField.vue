<script setup>
import FieldShell from './FieldShell.vue'
import { useField } from '../form'

/** A choice from a fixed list. `options`: [{ value, label }]. */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  required: { type: Boolean, default: false },
  options: { type: Array, required: true },
  placeholder: { type: String, default: '' },
  /** Shown while nothing is chosen, matching what the server stores in that case. */
  defaultValue: { type: String, default: '' },
})

const { form, id, value, error, describedBy } = useField(props)

function update(event) {
  value.value = event.target.value
}
</script>

<template>
  <FieldShell :id="id" :label="label" :hint="hint" :error="error" :required="required">
    <select
      :id="id"
      class="adm-input"
      :value="value || defaultValue"
      :disabled="form.isReadOnly.value"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @change="update"
    >
      <option v-if="placeholder || !required" value="">{{ placeholder || '—' }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
  </FieldShell>
</template>
