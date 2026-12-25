<script setup>
import FieldShell from './FieldShell.vue'
import { useField } from '../form'

/** A text box or, with `rows`, a multi-line text area. Empty text is stored as an empty string. */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  required: { type: Boolean, default: false },
  rows: { type: Number, default: 0 },
  type: { type: String, default: 'text' },
  lang: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  maxlength: { type: Number, default: undefined },
  autocomplete: { type: String, default: 'off' },
  inputmode: { type: String, default: undefined },
  readonly: { type: Boolean, default: false },
  /** id of a <datalist> with suggestions */
  list: { type: String, default: undefined },
})

const { form, id, value, error, describedBy } = useField(props)

function update(event) {
  value.value = event.target.value
}
</script>

<template>
  <FieldShell :id="id" :label="label" :hint="hint" :error="error" :required="required">
    <textarea
      v-if="rows"
      :id="id"
      class="adm-input"
      :rows="rows"
      :value="value ?? ''"
      :lang="lang"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :readonly="readonly || form.isReadOnly.value"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :aria-required="required || undefined"
      @input="update"
    />
    <input
      v-else
      :id="id"
      class="adm-input"
      :type="type"
      :value="value ?? ''"
      :lang="lang"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :list="list"
      :readonly="readonly || form.isReadOnly.value"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :aria-required="required || undefined"
      spellcheck="false"
      @input="update"
    />
  </FieldShell>
</template>
