<script setup>
import { computed, ref } from 'vue'
import { ACCEPT } from '../utils/upload'

/** The upload button for one field, and that upload's progress or problem. */
const props = defineProps({
  kind: { type: String, required: true },
  /** The running or failed upload for this field, from the uploads controller. */
  task: { type: Object, default: null },
  /** What is being uploaded, for the button's accessible name, e.g. "photo of the groom". */
  name: { type: String, required: true },
  replace: { type: Boolean, default: false },
  /** The button's text, instead of "Upload" or "Replace". */
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['file', 'cancel', 'retry', 'dismiss'])
const input = ref(null)

const percent = computed(() => Math.round((props.task?.progress ?? 0) * 100))
const statusText = computed(() => {
  switch (props.task?.phase) {
    case 'queued':
      return 'Waiting…'
    case 'preparing':
      return props.kind === 'image' ? 'Preparing…' : 'Starting…'
    default:
      return `${percent.value}%`
  }
})

function onChange(event) {
  const [file] = event.target.files ?? []
  // Cleared so that choosing the same file again still counts as a change.
  event.target.value = ''
  if (file) emit('file', file)
}
</script>

<template>
  <div class="min-h-9">
    <div v-if="task && task.phase !== 'error'" class="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
      <progress
        class="adm-progress"
        max="100"
        :value="task.phase === 'uploading' ? percent : undefined"
        :aria-label="`Uploading ${task.fileName}`"
      />
      <span class="adm-muted min-w-0 truncate text-[0.82rem]" role="status">
        <span class="tabular-nums">{{ statusText }}</span> {{ task.fileName }}
      </span>
      <button type="button" class="adm-btn adm-btn--small adm-btn--ghost" @click="emit('cancel')">
        Cancel<span class="sr-only"> upload of {{ task.fileName }}</span>
      </button>
    </div>

    <div v-else-if="task" class="adm-notice adm-notice--error" role="alert">
      <p class="break-words">{{ task.error }}</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button v-if="task.retry" type="button" class="adm-btn adm-btn--small" @click="emit('retry')">Try again</button>
        <button type="button" class="adm-btn adm-btn--small adm-btn--ghost" @click="emit('dismiss')">Dismiss</button>
      </div>
    </div>

    <button
      v-else
      type="button"
      class="adm-btn adm-btn--small"
      :disabled="disabled"
      :aria-label="label || `${replace ? 'Replace' : 'Upload'} ${name}`"
      @click="input?.click()"
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      {{ label || (replace ? 'Replace' : 'Upload') }}
    </button>
    <input ref="input" type="file" hidden :accept="ACCEPT[kind]" @change="onChange" />
  </div>
</template>
