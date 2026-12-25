<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { adminApi } from '../api'
import { fieldId, provideForm } from '../form'
import { useAdminSession } from '../session'
import { toast } from '../toast'
import TextField from '../fields/TextField.vue'
import DateTimeField from '../fields/DateTimeField.vue'
import SelectField from '../fields/SelectField.vue'
import { EVENT_TYPE_COPY, EVENT_TYPE_OPTIONS } from '../editor/sections'
import { slugSource } from '../../../server/lib/eventTypes.js'
import { COMMON_TIME_ZONES, isValidTimeZone, keepWallTime } from '../utils/time'
import { normalizeSlug, privateCode, slugify, SLUG_MAX_LENGTH } from '../utils/slug'
import { useDocumentMeta } from '@/composables/useDocumentMeta'

const router = useRouter()
const { siteUrl } = useAdminSession()

useDocumentMeta(() => ({ title: 'New invitation · Invitations admin' }))

const model = reactive({
  eventType: 'wedding',
  groomName: '',
  brideName: '',
  hostName: '',
  eventTitle: '',
  datetime: '',
  timeZone: 'Asia/Kolkata',
  slug: '',
})
const form = provideForm({ model, timeZone: () => model.timeZone })

const isWedding = computed(() => model.eventType === 'wedding')
const copy = computed(() => EVENT_TYPE_COPY[model.eventType] ?? EVENT_TYPE_COPY.wedding)
/** Temple events and other occasions have no sensible default name, so theirs is required. */
const titleRequired = computed(() => ['temple', 'special'].includes(model.eventType))

// The link follows the names until it is edited by hand.
const slugEdited = ref(false)
const withCode = ref(false)
const code = privateCode()

const suggestedSlug = computed(() => {
  const source = slugSource(model)
  if (!source) return ''
  const base = slugify(source, isWedding.value ? 'wedding' : 'invitation')
  return withCode.value ? `${base}-${code}` : base
})

watch(suggestedSlug, (value) => {
  if (!slugEdited.value) model.slug = value
})

function onSlugInput() {
  slugEdited.value = true
}

function useSuggestion() {
  slugEdited.value = false
  model.slug = suggestedSlug.value
}

// Availability is checked as the link is typed.
const slugCheck = ref({ state: 'idle', message: '' })
let slugTimer = null
let slugRequest = 0

watch(
  () => model.slug,
  (value) => {
    clearTimeout(slugTimer)
    const slug = value.trim()
    if (!slug) {
      slugCheck.value = { state: 'idle', message: '' }
      return
    }
    if (!normalizeSlug(slug)) {
      slugCheck.value = {
        state: 'invalid',
        message:
          slug.length > SLUG_MAX_LENGTH
            ? `Keep the link under ${SLUG_MAX_LENGTH} characters.`
            : 'Use lower-case letters, numbers and single hyphens (and not a reserved word such as "admin").',
      }
      return
    }
    slugCheck.value = { state: 'checking', message: 'Checking…' }
    const id = ++slugRequest
    slugTimer = setTimeout(async () => {
      try {
        const result = await adminApi.checkSlug(slug)
        if (id !== slugRequest) return
        slugCheck.value = result.available
          ? { state: 'available', message: 'This link is free.' }
          : { state: 'taken', message: 'Another invitation already uses this link.' }
      } catch {
        if (id === slugRequest) slugCheck.value = { state: 'idle', message: '' }
      }
    }, 350)
  },
)
onBeforeUnmount(() => clearTimeout(slugTimer))

const zoneValid = computed(() => isValidTimeZone(model.timeZone))

// A muhurtham picked as 06:48 stays 06:48 when the time zone is changed afterwards.
let lastValidZone = model.timeZone
watch(
  () => model.timeZone,
  (zone) => {
    if (!isValidTimeZone(zone)) return
    if (model.datetime && zone !== lastValidZone) model.datetime = keepWallTime(model.datetime, lastValidZone, zone)
    lastValidZone = zone
  },
)
const busy = ref(false)
const message = ref('')

function validate() {
  const problems = []
  if (isWedding.value) {
    if (!model.groomName.trim()) problems.push({ path: 'groomName', message: "Enter the groom's name." })
    if (!model.brideName.trim()) problems.push({ path: 'brideName', message: "Enter the bride's name." })
  } else {
    if (!model.hostName.trim()) problems.push({ path: 'hostName', message: `Enter the ${copy.value.hostLabel.toLowerCase()}.` })
    if (titleRequired.value && !model.eventTitle.trim()) {
      problems.push({ path: 'eventTitle', message: `Enter the ${copy.value.titleLabel.toLowerCase()}.` })
    }
  }
  if (!zoneValid.value) problems.push({ path: 'timeZone', message: 'Unknown time zone. Use a name such as Asia/Kolkata.' })
  if (!model.datetime) problems.push({ path: 'datetime', message: `Choose the ${copy.value.date.toLowerCase()}.` })
  if (slugCheck.value.state === 'invalid') problems.push({ path: 'slug', message: slugCheck.value.message })
  if (slugCheck.value.state === 'taken') problems.push({ path: 'slug', message: slugCheck.value.message })
  return problems
}

async function submit() {
  if (busy.value) return
  message.value = ''
  const problems = validate()
  form.setErrors(problems)
  if (problems.length) {
    document.getElementById(fieldId(problems[0].path))?.focus()
    return
  }
  busy.value = true
  try {
    const names = isWedding.value
      ? { groomName: model.groomName.trim(), brideName: model.brideName.trim() }
      : { hostName: model.hostName.trim(), eventTitle: model.eventTitle.trim() || undefined }
    const { wedding } = await adminApi.createWedding({
      eventType: model.eventType,
      ...names,
      datetime: model.datetime,
      timeZone: model.timeZone.trim(),
      slug: model.slug.trim() || undefined,
    })
    toast('Invitation created as a draft')
    router.replace({ name: 'admin-wedding-edit', params: { id: wedding.id } })
  } catch (error) {
    if (error.fields?.length) form.setErrors(error.fields)
    else message.value = error.message
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl px-4 py-6 sm:py-8">
    <RouterLink :to="{ name: 'admin-weddings' }" class="adm-muted text-[0.9rem] hover:underline">← All invitations</RouterLink>
    <h1 class="mt-2 text-[1.5rem] font-bold">New invitation</h1>
    <p class="adm-muted mt-1">
      Start with the essentials. The invitation is created as a draft with texts for the occasion filled in; you can edit everything
      next.
    </p>

    <form class="adm-card mt-6 space-y-5 p-5 sm:p-6" novalidate @submit.prevent="submit">
      <div v-if="message" class="adm-notice adm-notice--error" role="alert">{{ message }}</div>

      <SelectField
        path="eventType"
        label="Event type"
        :options="EVENT_TYPE_OPTIONS"
        required
        hint="Sets the entrance doors, the colours and the starting texts. It can be changed later."
      />

      <div v-if="isWedding" class="grid gap-5 sm:grid-cols-2">
        <TextField path="groomName" label="Groom's name" hint="As it should appear, e.g. Sai Krishna" required :maxlength="60" />
        <TextField path="brideName" label="Bride's name" hint="As it should appear, e.g. Sri Lakshmi" required :maxlength="60" />
      </div>
      <div v-else class="grid gap-5 sm:grid-cols-2">
        <TextField path="hostName" :label="copy.hostLabel" :hint="`As it should appear, ${copy.hostHint}`" required :maxlength="80" />
        <TextField path="eventTitle" :label="copy.titleLabel" :hint="copy.titleHint" :required="titleRequired" :maxlength="120" />
      </div>

      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <TextField path="timeZone" label="Venue time zone" required hint="Where the event takes place." />
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="option in COMMON_TIME_ZONES.slice(0, 4)"
              :key="option.zone"
              type="button"
              class="rounded-full border px-2.5 py-0.5 text-[0.78rem]"
              :class="model.timeZone === option.zone ? 'border-[#7a1828] bg-[#7a1828] text-white' : 'border-[#cfc6bb] bg-white'"
              @click="model.timeZone = option.zone"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
        <DateTimeField path="datetime" :label="copy.date" required />
      </div>

      <div>
        <!-- Typing in the link field (an input event from inside) stops it following the names. -->
        <div @input="onSlugInput">
          <TextField
            path="slug"
            label="Link name"
            :hint="`${siteUrl.replace(/^https?:\/\//, '')}/${model.slug || '…'}`"
            :maxlength="SLUG_MAX_LENGTH"
          />
        </div>
        <p
          v-if="slugCheck.message && !form.errors.slug"
          class="mt-1 text-[0.8rem] font-medium"
          :class="{
            'text-[#1a7f45]': slugCheck.state === 'available',
            'text-[#b42318]': slugCheck.state === 'taken' || slugCheck.state === 'invalid',
            'adm-muted': slugCheck.state === 'checking',
          }"
          aria-live="polite"
        >
          {{ slugCheck.message }}
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <label class="flex items-center gap-2 text-[0.9rem]">
            <input v-model="withCode" type="checkbox" class="adm-checkbox" />
            Add a private code so the link is hard to guess
          </label>
          <button
            v-if="slugEdited && suggestedSlug && model.slug !== suggestedSlug"
            type="button"
            class="adm-link text-[0.85rem]"
            @click="useSuggestion"
          >
            Use suggested link
          </button>
        </div>
        <p class="adm-hint">The link can be changed until the invitation is published. Leave it empty to generate one from the names.</p>
      </div>

      <div class="flex flex-wrap justify-end gap-2 border-t border-[#ece7e0] pt-5">
        <RouterLink :to="{ name: 'admin-weddings' }" class="adm-btn">Cancel</RouterLink>
        <button type="submit" class="adm-btn adm-btn--primary" :disabled="busy">
          <span v-if="busy" class="adm-spinner" aria-hidden="true" />
          Create invitation
        </button>
      </div>
    </form>
  </div>
</template>
