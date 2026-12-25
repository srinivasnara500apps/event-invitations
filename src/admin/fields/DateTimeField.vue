<script setup>
import { computed } from 'vue'
import FieldShell from './FieldShell.vue'
import { useField } from '../form'
import { isoToWallTime, isValidTimeZone, wallTimeToIso } from '../utils/time'

/**
 * Date and time as it reads on the venue's clock. Stored as ISO with the venue's UTC offset,
 * whatever time zone the staff member's own device is in.
 */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  required: { type: Boolean, default: false },
})

const { form, id, value, error, describedBy } = useField(props)
const zone = computed(() => form.timeZone.value)
const zoneValid = computed(() => isValidTimeZone(zone.value))
const wall = computed(() => isoToWallTime(value.value, zone.value))
const fullHint = computed(() => {
  const where = zoneValid.value ? `Venue time (${zone.value}).` : 'Set a valid time zone first.'
  return props.hint ? `${props.hint} ${where}` : where
})

function update(event) {
  const next = event.target.value
  value.value = next ? wallTimeToIso(next, zone.value) : ''
}
</script>

<template>
  <FieldShell :id="id" :label="label" :hint="fullHint" :error="error" :required="required">
    <input
      :id="id"
      class="adm-input"
      type="datetime-local"
      :value="wall"
      :readonly="form.isReadOnly.value || !zoneValid"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${id}-error` : `${id}-hint`"
      :aria-required="required || undefined"
      @input="update"
    />
  </FieldShell>
</template>
