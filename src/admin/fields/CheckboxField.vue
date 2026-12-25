<script setup>
import { useField } from '../form'

/** A yes/no setting. */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  /** What an unset value means to the invitation (e.g. the venue map shows unless turned off). */
  defaultValue: { type: Boolean, default: false },
})

const { form, id, value, error, describedBy } = useField(props)

function update(event) {
  value.value = event.target.checked
}
</script>

<template>
  <div class="adm-field">
    <label :for="id" class="flex items-start gap-2.5 py-1 cursor-pointer">
      <input
        :id="id"
        type="checkbox"
        class="adm-checkbox mt-0.5"
        :checked="value === undefined || value === null ? defaultValue : Boolean(value)"
        :disabled="form.isReadOnly.value"
        :aria-describedby="describedBy"
        @change="update"
      />
      <span>
        <span class="text-[0.92rem] font-medium">{{ label }}</span>
        <span v-if="hint" :id="`${id}-hint`" class="adm-hint block mt-0">{{ hint }}</span>
      </span>
    </label>
    <p v-if="error" :id="`${id}-error`" class="adm-error">{{ error }}</p>
  </div>
</template>
