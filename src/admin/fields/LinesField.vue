<script setup>
import { ref, watch } from 'vue'
import FieldShell from './FieldShell.vue'
import { useField } from '../form'

/** One entry per line (address lines, the padas of a slokam). Stored as a list of strings. */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: 'One per line.' },
  rows: { type: Number, default: 4 },
  lang: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
})

const { form, id, value, error, describedBy } = useField(props)

const toText = (list) => (Array.isArray(list) ? list.join('\n') : '')
// The text is kept locally so pressing Enter at the end does not lose the new, still empty, line.
const text = ref(toText(value.value))

watch(value, (list) => {
  if (toText(list) !== text.value) text.value = toText(list)
})

function update(event) {
  text.value = event.target.value
  value.value = text.value === '' ? [] : text.value.split(/\r?\n/)
}
</script>

<template>
  <FieldShell :id="id" :label="label" :hint="hint" :error="error">
    <textarea
      :id="id"
      class="adm-input"
      :rows="rows"
      :value="text"
      :lang="lang"
      :placeholder="placeholder"
      :readonly="form.isReadOnly.value"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="update"
    />
  </FieldShell>
</template>
