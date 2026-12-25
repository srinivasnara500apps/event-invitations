<script setup>
import { computed, ref, watch } from 'vue'
import TextField from './TextField.vue'
import UploadControl from '../components/UploadControl.vue'
import { fieldId, getByPath, setByPath, useForm } from '../form'
import { uploadKey, useUploads } from '../uploads'
import { fileExtension, titleFromFileName } from '../utils/upload'
import { formatDuration, parseDuration } from '../utils/time'
import { audioFromVideo, isTrimmableMusic, musicClip, musicPageProblem, withMusicClip } from '../../../server/lib/musicUrl.js'
import { youTubeEmbedUrl } from '../../../server/lib/youTube.js'

/**
 * The background music: upload a music file, or a video whose sound becomes the music (when this
 * server has uploads), or paste an address; listen to it here. Uploaded music can be cut to the part
 * that should play. An uploaded file's name becomes the track name when none is set.
 * A YouTube video link plays as the invitation's background music, through YouTube's player kept out of sight.
 */
const props = defineProps({
  /** The music object, e.g. "content.music" (holding src and title). */
  path: { type: String, required: true },
  label: { type: String, default: 'Music' },
  hint: { type: String, default: '' },
})

const form = useForm()
const uploads = useUploads()
const canUpload = computed(() => Boolean(uploads?.enabled.value) && !form.isReadOnly.value)

const music = computed(() => getByPath(form.model, props.path))
const src = computed(() => {
  const value = music.value?.src
  return typeof value === 'string' && /^(https?:\/\/|\/(?!\/))\S+$/.test(value.trim()) ? value.trim() : ''
})
const task = computed(() => (uploads && music.value ? uploads.get(uploadKey(music.value, 'src')) : null))
const key = () => uploadKey(music.value, 'src')

/** YouTube's player for a YouTube video link, so staff can check the video (guests only hear it). */
const youTube = computed(() => youTubeEmbedUrl(src.value))
// A JioSaavn (or Spotify, Instagram…) link is a page, not a music file: it is saved, but staff are told
// straight away that guests will not hear it.
const pageProblem = computed(() => musicPageProblem(src.value))

/** The address of music just taken from a video here: Cloudinary makes it when first asked for. */
const fromVideo = ref('')

function upload(file, kind) {
  if (!music.value || typeof music.value !== 'object') setByPath(form.model, props.path, {})
  const holder = music.value
  uploads.start(uploadKey(holder, 'src'), file, {
    kind,
    onDone: (result) => {
      // A video plays only its sound, as MP3. An MP4 chosen as a music file may be a video too.
      const isVideo = kind === 'video' || (fileExtension(result.fileName) === 'mp4' && result.width > 0)
      holder.src = isVideo ? audioFromVideo(result.url) : result.url
      fromVideo.value = isVideo ? holder.src : ''
      const title = titleFromFileName(result.fileName)
      if (title && !holder.title?.trim()) holder.title = title
      delete form.errors[`${props.path}.src`]
    },
  })
}

// ---- Playing only part of it ----

const id = computed(() => fieldId(`${props.path}.clip`))
const trimmable = computed(() => isTrimmableMusic(src.value))
const startText = ref('')
const endText = ref('')
const trimError = ref('')
const playError = ref(false)

watch(
  src,
  (value) => {
    const { start, end } = musicClip(value)
    startText.value = formatDuration(start)
    endText.value = formatDuration(end)
    trimError.value = ''
    playError.value = false
  },
  { immediate: true },
)

function applyTrim() {
  if (!trimmable.value || form.isReadOnly.value) return
  const start = parseDuration(startText.value)
  const end = parseDuration(endText.value)
  if (Number.isNaN(start) || Number.isNaN(end)) {
    trimError.value = 'Write the times as minutes and seconds, such as 0:45 or 1:30.'
    return
  }
  if (start !== null && end !== null && end <= start) {
    trimError.value = '“Stop at” must be later than “Play from”.'
    return
  }
  trimError.value = ''
  const next = withMusicClip(src.value, { start, end })
  if (next !== src.value) {
    if (fromVideo.value === src.value) fromVideo.value = next
    music.value.src = next
  } else {
    // Same times, written differently ("75" for "1:15"): show them the usual way.
    startText.value = formatDuration(start)
    endText.value = formatDuration(end)
  }
}
</script>

<template>
  <div class="space-y-2">
    <TextField
      :path="`${path}.src`"
      :label="label"
      type="url"
      inputmode="url"
      :hint="
        [
          canUpload
            ? 'Upload an MP3 or M4A file, use the sound of a video, or paste an address: a music file or a YouTube video.'
            : 'A full https:// address of a music file or a YouTube video, or a path on this site.',
          hint,
        ]
          .filter(Boolean)
          .join(' ')
      "
    />

    <UploadControl
      v-if="task"
      :kind="task.kind"
      :name="task.kind === 'video' ? 'video' : 'music file'"
      :task="task"
      @cancel="uploads.cancel(key())"
      @retry="uploads.retry(key())"
      @dismiss="uploads.dismiss(key())"
    />
    <div v-else-if="canUpload" class="flex flex-wrap items-start gap-2">
      <UploadControl kind="audio" name="music file" :replace="Boolean(src)" @file="upload($event, 'audio')" />
      <UploadControl kind="video" name="video" label="Use a video’s sound" @file="upload($event, 'video')" />
    </div>
    <p v-if="canUpload && !task" class="adm-hint">
      A video (MP4 or MOV, up to 40 MB) is kept on Cloudinary and the invitation plays only its sound. Use the couple’s own
      videos or music you have the rights to.
    </p>

    <fieldset v-if="trimmable" class="space-y-1 pt-1" :aria-describedby="`${id}-hint`">
      <legend class="adm-label">Play only part of it <span class="adm-muted font-normal">(optional)</span></legend>
      <div class="flex flex-wrap items-end gap-3">
        <label class="grid gap-1 text-[0.82rem]" :for="`${id}-start`">
          Play from
          <input
            :id="`${id}-start`"
            v-model="startText"
            class="adm-input w-28"
            placeholder="0:00"
            autocomplete="off"
            spellcheck="false"
            :readonly="form.isReadOnly.value"
            :aria-invalid="trimError ? 'true' : undefined"
            @change="applyTrim"
            @keydown.enter.prevent="applyTrim"
          />
        </label>
        <label class="grid gap-1 text-[0.82rem]" :for="`${id}-end`">
          Stop at
          <input
            :id="`${id}-end`"
            v-model="endText"
            class="adm-input w-28"
            placeholder="the end"
            autocomplete="off"
            spellcheck="false"
            :readonly="form.isReadOnly.value"
            :aria-invalid="trimError ? 'true' : undefined"
            @change="applyTrim"
            @keydown.enter.prevent="applyTrim"
          />
        </label>
      </div>
      <p v-if="trimError" class="adm-error" role="alert">{{ trimError }}</p>
      <p :id="`${id}-hint`" class="adm-hint">
        Minutes and seconds, such as 0:45. Leave a box empty for the beginning or the end. The invitation repeats this part.
      </p>
    </fieldset>

    <template v-if="youTube">
      <p class="adm-notice adm-notice--info" role="status">
        Guests hear this song in the background once they open the invitation, with the usual music button to pause or
        mute it. It plays through YouTube’s player kept out of sight, so YouTube may play an ad first, and some browsers
        (possibly iPhones) do not let it start: the music button then disappears. For music every guest hears, upload the
        song. If the player below says the video is unavailable, its owner does not allow it on other websites: choose
        another video or upload the music. Some videos also refuse to play when the invitation is opened by an IP number
        (such as http://192.168…) instead of a web address.
      </p>
      <div class="adm-video max-w-md">
        <iframe
          :key="youTube"
          :src="youTube"
          title="The song on YouTube"
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        />
      </div>
    </template>
    <p v-else-if="pageProblem" class="adm-notice adm-notice--warning" role="status">{{ pageProblem }}</p>

    <!-- preload="none": nothing is downloaded until someone presses play. Music just taken from a video is
         asked for straight away, so Cloudinary starts making it and any problem shows up here. -->
    <audio
      v-if="src && !youTube && !pageProblem"
      :key="src"
      :src="src"
      controls
      :preload="fromVideo === src ? 'metadata' : 'none'"
      class="h-10 w-full max-w-md"
      aria-label="Listen to the music"
      @error="playError = true"
    />
    <p v-if="src && playError && !youTube && !pageProblem" class="adm-notice adm-notice--error" role="alert">
      This music could not be played. Check the address<template v-if="trimmable"> and the times above: they must be within
      the track, and a video must have sound</template>.
    </p>
    <p v-else-if="src && fromVideo === src" class="adm-hint" role="status">
      Cloudinary takes the sound from the video the first time it is played, which can take a little while for a long video.
      Press play to check it.
    </p>
  </div>
</template>
