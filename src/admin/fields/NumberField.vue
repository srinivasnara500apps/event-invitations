<script setup>
import FieldShell from './FieldShell.vue'
import { useField } from '../form'

/** A number. Empty means "not set". */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  required: { type: Boolean, default: false },
  min: { type: Number, default: undefined },
  max: { type: Number, default: undefined },
  step: { type: [Number, String], default: 1 },
  placeholder: { type: String, default: undefined },
})

const { form, id, value, error, describedBy } = useField(props)

function update(event) {
  const raw = event.target.value
  // Half-typed input such as "-" reads as empty in a number field; keep it empty rather than NaN.
  value.value = raw === '' ? '' : Number(raw)
}
</script>

<template>
  <FieldShell :id="id" :label="label" :hint="hint" :error="error" :required="required">
    <input
      :id="id"
      class="adm-input"
      type="number"
      :value="value ?? ''"
      :min="min"
      :max="max"
      :step="step"
      :placeholder="placeholder"
      :inputmode="Number(step) % 1 === 0 && (min ?? 0) >= 0 ? 'numeric' : 'decimal'"
      :readonly="form.isReadOnly.value"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :aria-required="required || undefined"
      @input="update"
    />
  </FieldShell>
</template>
