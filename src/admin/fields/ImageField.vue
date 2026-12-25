<script setup>
import { computed, ref, watch } from 'vue'
import TextField from './TextField.vue'
import UploadControl from '../components/UploadControl.vue'
import { getByPath, setByPath, useForm } from '../form'
import { applyUploadedPhoto, uploadKey, useUploads } from '../uploads'
import { optimizeImage } from '../../../server/lib/mediaUrl.js'

/**
 * A photo: upload it (when this server has uploads), or paste its address. The small preview shows
 * a wrong link before the client sees it.
 */
const props = defineProps({
  path: { type: String, required: true },
  label: { type: String, default: 'Photo address' },
  /** Shown when uploads are on; `addressHint` when they are off. */
  hint: { type: String, default: 'Upload a photo, or paste a full https:// address.' },
  addressHint: {
    type: String,
    default: 'A full https:// address, or a path on this site such as /images/couple.jpg.',
  },
  /** What the photo is, for the upload button's accessible name. */
  name: { type: String, default: 'photo' },
  required: { type: Boolean, default: false },
  /** Gallery photos: fill in the row's width and height from the upload. */
  setSize: { type: Boolean, default: false },
})

const form = useForm()
const uploads = useUploads()
const canUpload = computed(() => Boolean(uploads?.enabled.value) && !form.isReadOnly.value)

const parentPath = computed(() => props.path.slice(0, props.path.lastIndexOf('.')))
const field = computed(() => props.path.slice(props.path.lastIndexOf('.') + 1))

/** The upload filling this field, if any. Found through the row object, so it follows the row when it moves. */
const task = computed(() => {
  const holder = getByPath(form.model, parentPath.value)
  return uploads && holder && typeof holder === 'object' ? uploads.get(uploadKey(holder, field.value)) : null
})

function upload(file) {
  if (!getByPath(form.model, parentPath.value)) setByPath(form.model, parentPath.value, {})
  const holder = getByPath(form.model, parentPath.value)
  const key = field.value
  uploads.start(uploadKey(holder, key), file, {
    kind: 'image',
    onDone: (result) => {
      applyUploadedPhoto(holder, key, result, { setSize: props.setSize })
      delete form.errors[props.path]
    },
  })
}

const holderKey = () => uploadKey(getByPath(form.model, parentPath.value), field.value)

const dragging = ref(false)
function onDragLeave(event) {
  // Moving over the field's own children also fires dragleave.
  if (!event.currentTarget.contains(event.relatedTarget)) dragging.value = false
}
function onDrop(event) {
  dragging.value = false
  const [file] = event.dataTransfer?.files ?? []
  if (file && canUpload.value && !task.value) upload(file)
}

const broken = ref(false)
const src = ref('')
watch(
  () => getByPath(form.model, props.path),
  (value) => {
    broken.value = false
    src.value = typeof value === 'string' && /^(https?:\/\/|\/(?!\/))\S+$/.test(value.trim()) ? value.trim() : ''
  },
  { immediate: true },
)
// Uploaded photos are previewed from a small copy made by Cloudinary.
const previewSrc = computed(() => (src.value ? optimizeImage(src.value, 160) : ''))
</script>

<template>
  <div
    class="-m-1.5 rounded-xl p-1.5"
    :class="{ 'adm-drop-over': dragging }"
    @dragover.prevent="dragging = canUpload"
    @dragleave="onDragLeave"
    @drop.prevent="onDrop"
  >
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <TextField
          :path="path"
          :label="label"
          :hint="canUpload ? hint : addressHint"
          :required="required"
          type="url"
          inputmode="url"
        />
      </div>
      <div
        class="mt-6 grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-lg border border-[#e4ded6] bg-[#f3f0ec] text-[0.7rem] text-[#6b625b]"
        aria-hidden="true"
      >
        <img v-if="previewSrc && !broken" :src="previewSrc" alt="" class="h-full w-full object-cover" loading="lazy" @error="broken = true" />
        <span v-else-if="broken" class="px-1 text-center text-[#b42318]">Not found</span>
        <span v-else>No photo</span>
      </div>
    </div>
    <UploadControl
      v-if="canUpload || task"
      class="mt-2"
      kind="image"
      :name="name"
      :task="task"
      :replace="Boolean(src)"
      @file="upload"
      @cancel="uploads.cancel(holderKey())"
      @retry="uploads.retry(holderKey())"
      @dismiss="uploads.dismiss(holderKey())"
    />
  </div>
</template>
