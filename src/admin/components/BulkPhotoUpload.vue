<script setup>
import { ref } from 'vue'
import { getByPath, setByPath, useForm } from '../form'
import { toast } from '../toast'
import { applyUploadedPhoto, uploadKey, useUploads } from '../uploads'
import { ACCEPT } from '../utils/upload'

/** Drop or choose many photos at once; each becomes a new gallery row that fills in when its upload ends. */
const props = defineProps({
  path: { type: String, required: true },
  max: { type: Number, required: true },
  /** () => a new, empty row */
  newItem: { type: Function, required: true },
})

const form = useForm()
const uploads = useUploads()
const input = ref(null)
const dragging = ref(false)

function addFiles(fileList) {
  const files = [...(fileList ?? [])]
  if (!files.length) return
  if (!Array.isArray(getByPath(form.model, props.path))) setByPath(form.model, props.path, [])
  const rows = getByPath(form.model, props.path)
  const room = Math.max(0, props.max - rows.length)
  if (files.length > room) {
    toast(
      room
        ? `Only ${room} more ${room === 1 ? 'photo fits' : 'photos fit'}: the gallery holds at most ${props.max}. The first ${room} are uploading.`
        : `The gallery already has the most photos allowed (${props.max}).`,
      { tone: 'error', duration: 7000 },
    )
  }
  for (const file of files.slice(0, room)) {
    rows.push(props.newItem())
    const row = rows.at(-1)
    uploads.start(uploadKey(row, 'src'), file, {
      kind: 'image',
      onDone: (result) => applyUploadedPhoto(row, 'src', result, { setSize: true }),
    })
  }
}

function onChange(event) {
  const files = event.target.files
  addFiles(files)
  event.target.value = ''
}

function onDrop(event) {
  dragging.value = false
  addFiles(event.dataTransfer?.files)
}

function onDragLeave(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) dragging.value = false
}
</script>

<template>
  <div
    class="adm-dropzone flex flex-col items-center gap-2 px-4 py-5 text-center sm:flex-row sm:text-left"
    :class="{ 'is-over': dragging }"
    @dragover.prevent="dragging = true"
    @dragleave="onDragLeave"
    @drop.prevent="onDrop"
  >
    <svg class="h-8 w-8 flex-none text-[#9a8f85]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m21 16-5.2-5.2a1.5 1.5 0 0 0-2.1 0L5 19.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <p class="adm-muted min-w-0 flex-1 text-[0.88rem]">
      <span class="font-semibold text-[#1f1a17]">Drop photos here</span>, or choose several at once. JPEG, PNG, WebP or
      HEIC; large photos are made smaller before uploading.
    </p>
    <button type="button" class="adm-btn adm-btn--primary adm-btn--small flex-none" @click="input?.click()">
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      Upload photos
    </button>
    <input ref="input" type="file" hidden multiple :accept="ACCEPT.image" @change="onChange" />
  </div>
</template>
