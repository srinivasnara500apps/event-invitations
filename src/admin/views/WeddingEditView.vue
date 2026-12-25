<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, RouterLink, useRouter } from 'vue-router'
import { adminApi } from '../api'
import { confirmAction } from '../confirm'
import { fieldId, provideForm } from '../form'
import { useAdminSession } from '../session'
import { toast } from '../toast'
import { provideUploads } from '../uploads'
import FormSection from '../components/FormSection.vue'
import StatusBadge from '../components/StatusBadge.vue'
import TextField from '../fields/TextField.vue'
import SelectField from '../fields/SelectField.vue'
import ContentSections from '../editor/ContentSections.vue'
import StatusPanel from '../editor/StatusPanel.vue'
import { EDITOR_SECTIONS, EVENT_TYPE_OPTIONS, editorSections } from '../editor/sections'
import { EVENT_TYPE_INFO, eventTypeOf, honoreeLine, occasionTitle } from '../../../server/lib/eventTypes.js'
import { createEventContent } from '../../../server/lib/startingTexts.js'
import { compact } from '../utils/compact'
import { isValidTimeZone, keepWallTime } from '../utils/time'
import { useDocumentMeta } from '@/composables/useDocumentMeta'

const props = defineProps({
  id: { type: String, required: true },
})

const router = useRouter()
const { staff, siteUrl, uploadsEnabled } = useAdminSession()
const isAdmin = computed(() => staff.value?.role === 'admin')

/** The record as last saved on the server. */
const record = shallowRef(null)
/** What the form edits. */
const model = reactive({ slug: '', content: {}, client: {}, notes: '' })
const form = provideForm({ model, timeZone: () => model.content?.timeZone || 'Asia/Kolkata' })
const uploads = provideUploads({ weddingId: () => props.id, enabled: () => uploadsEnabled.value })
/** Files still uploading: saving waits for them, so a half-finished photo is never saved. */
const uploading = computed(() => uploads.active.value)
const uploadingText = computed(() => `Uploading ${uploading.value} ${uploading.value === 1 ? 'file' : 'files'}…`)

const loading = ref(true)
const loadError = ref(null)
const saving = ref(false)
const busyAction = ref('')
const conflict = ref(null)
const summary = ref(null)
let leaving = false

// ---- Unsaved-change tracking -------------------------------------------------------------------

const toSnapshot = ({ slug, content, client, notes }) => JSON.stringify(compact({ slug, content, client, notes }) ?? {})
const baseline = ref('')
const snapshot = computed(() => toSnapshot(model))
const dirty = computed(() => Boolean(record.value) && snapshot.value !== baseline.value)

/** "Sai Krishna & Sri Lakshmi" for a wedding, "1st Birthday · Aarav" otherwise. */
function headline(content) {
  if (!content) return 'Invitation'
  if (eventTypeOf(content) === 'wedding') {
    return `${content.groom?.displayName || '—'} & ${content.bride?.displayName || '—'}`
  }
  return `${occasionTitle(content)} · ${honoreeLine(content) || '—'}`
}

useDocumentMeta(() => ({ title: `${dirty.value ? '• ' : ''}${headline(record.value?.content)} · Invitations admin` }))

const eventType = computed(() => eventTypeOf(model.content))

/**
 * After the event type is changed, the standard texts (doors, blessing, opening lines, date heading,
 * family message, closing…) still suit the old type. This puts in the new type's starting texts and keeps
 * everything specific to the event: names, dates, venue, photos, functions, contacts, music.
 */
async function useStartingTexts() {
  const type = eventType.value
  const confirmed = await confirmAction({
    title: `Use the starting texts for a ${EVENT_TYPE_INFO[type].label.toLowerCase()}?`,
    message:
      'The doors, blessing, slokam, opening lines, date heading, ritual, family message, RSVP message and closing are replaced. Names, dates, venue, photos, functions, contacts and music are kept. Nothing is saved until you save.',
    confirmLabel: 'Replace texts',
  })
  if (!confirmed) return
  const content = model.content
  const fresh = createEventContent({ eventType: type, datetime: content.muhurtham?.datetime, timeZone: content.timeZone })
  const picture = content.blessings?.image
  const replace = (key) => {
    if (fresh[key]) content[key] = fresh[key]
    else delete content[key]
  }
  ;['entrance', 'blessings', 'slokam', 'invitation'].forEach(replace)
  // An uploaded blessing picture is a photo, not a text: it stays.
  if (picture?.src) content.blessings = { ...content.blessings, image: picture }
  const { label, labelTelugu, ritual, mantra } = fresh.muhurtham
  content.muhurtham = { ...content.muhurtham, label, labelTelugu, ritual, mantra }
  content.familyMessage = { ...content.familyMessage, ...fresh.familyMessage }
  content.rsvp = { ...content.rsvp, heading: fresh.rsvp.heading, message: fresh.rsvp.message }
  content.closing = { ...fresh.closing, hashtag: content.closing?.hashtag }
  if (type !== 'wedding') {
    // The host's own details stay; the occasion's name and relation are filled only where empty.
    const { title, titleTelugu, relation } = fresh.host
    content.host = { title, titleTelugu, relation, ...compact(content.host ?? {}) }
  }
  toast('Starting texts put in. Review them, then save.')
}

// Times are typed as the venue's clock reads; a new time zone keeps them as typed.
let lastValidZone = 'Asia/Kolkata'
watch(
  () => model.content?.timeZone,
  (zone) => {
    if (!isValidTimeZone(zone)) return
    if (zone !== lastValidZone) {
      const shift = (holder, key) => {
        if (holder?.[key]) holder[key] = keepWallTime(holder[key], lastValidZone, zone)
      }
      shift(model.content.muhurtham, 'datetime')
      for (const fn of model.content.functions ?? []) {
        shift(fn, 'start')
        shift(fn, 'end')
      }
      shift(model.content.rsvp, 'deadline')
    }
    lastValidZone = zone
  },
)

/** Replaces the form with a record from the server. */
function apply(wedding) {
  // Uploads belong to the objects being replaced.
  uploads.cancelAll()
  record.value = wedding
  lastValidZone = wedding.content?.timeZone || 'Asia/Kolkata'
  model.slug = wedding.slug
  model.content = structuredClone(wedding.content ?? {})
  model.client = { ...wedding.client }
  model.notes = wedding.notes ?? ''
  baseline.value = snapshot.value
}

async function load() {
  loading.value = true
  loadError.value = null
  conflict.value = null
  form.clearErrors()
  try {
    const { wedding } = await adminApi.getWedding(props.id)
    apply(wedding)
  } catch (error) {
    loadError.value = error
  } finally {
    loading.value = false
  }
}

watch(() => props.id, load, { immediate: true })

// ---- Problems reported by the server ----------------------------------------------------------

const RECORD_FIELDS = new Set(['slug', 'client', 'notes'])

/** Server paths are relative to the content ("groom.displayName"); form paths include it. */
function toFormPath(path) {
  if (!path) return 'content'
  return RECORD_FIELDS.has(path.split('.')[0]) ? path : `content.${path}`
}

/** The closest element on the page for a field path (a list row when the field itself is missing). */
function findTarget(path) {
  let current = path
  while (current) {
    const element = document.getElementById(fieldId(current))
    if (element) return element
    current = current.includes('.') ? current.slice(0, current.lastIndexOf('.')) : ''
  }
  return null
}

const problems = computed(() =>
  Object.entries(form.errors).map(([path, message]) => {
    const target = findTarget(path)
    const label = target ? document.querySelector(`label[for="${target.id}"]`)?.textContent?.replace('*', '').trim() : ''
    const section = target?.closest('section')?.querySelector('h2')?.textContent?.trim() ?? ''
    const row = /\.(\d+)(?:\.|$)/.exec(path)
    return {
      path,
      message,
      where: [section, row ? `item ${Number(row[1]) + 1}` : '', label].filter(Boolean).join(' › '),
      targetId: target?.id,
    }
  }),
)

function goTo(targetId) {
  const element = targetId && document.getElementById(targetId)
  if (!element) return
  const control = element.matches('input, select, textarea') ? element : element.querySelector('input, select, textarea')
  element.scrollIntoView({ block: 'center', behavior: 'smooth' })
  control?.focus({ preventScroll: true })
}

async function handleError(error) {
  if (error.code === 'REVISION_CONFLICT') {
    conflict.value = error
    await nextTick()
    document.getElementById('edit-conflict')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    return
  }
  if (error.status === 401) return // The admin layout explains and offers to sign in again.
  if (error.status === 404) {
    loadError.value = error
    return
  }
  if (error.fields?.length) {
    form.setErrors(error.fields.map((field) => ({ path: toFormPath(field.path), message: field.message })))
    toast(`Not saved: ${error.fields.length === 1 ? '1 field needs' : `${error.fields.length} fields need`} attention.`, {
      tone: 'error',
    })
    await nextTick()
    summary.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    summary.value?.focus({ preventScroll: true })
    return
  }
  toast(error.message, { tone: 'error', duration: 6000 })
}

// ---- Saving --------------------------------------------------------------------------------------

function waitForUploads() {
  if (!uploading.value) return false
  toast('Wait for the uploads to finish first.', { tone: 'error' })
  return true
}

async function save({ quiet = false } = {}) {
  if (saving.value || !record.value) return false
  if (waitForUploads()) return false
  saving.value = true
  const sent = snapshot.value
  try {
    const { wedding } = await adminApi.saveWedding(props.id, {
      revision: record.value.revision,
      slug: model.slug.trim(),
      content: model.content,
      client: model.client,
      notes: model.notes,
    })
    form.clearErrors()
    conflict.value = null
    if (snapshot.value === sent) {
      // Show the stored version (phone numbers as digits, blank rows gone…).
      apply(wedding)
    } else {
      // Typing continued during the save: keep it, and compare against what was stored.
      record.value = wedding
      baseline.value = toSnapshot(wedding)
    }
    if (!quiet) toast('Changes saved')
    return true
  } catch (error) {
    await handleError(error)
    return false
  } finally {
    saving.value = false
  }
}

function onSubmit() {
  if (dirty.value) save()
}

/** Someone else saved first: take their version, or save this one over it. */
async function resolveConflict(keepMine) {
  if (!keepMine) {
    await load()
    toast('Loaded the latest version')
    return
  }
  try {
    const { wedding } = await adminApi.getWedding(props.id)
    record.value = wedding
    conflict.value = null
    await save()
  } catch (error) {
    await handleError(error)
  }
}

// ---- Status, links, duplicate, delete ----------------------------------------------------------

const STATUS_TOASTS = {
  review: 'Marked for client review. Send the client the preview link.',
  published: 'Published. The invitation link is live.',
  archived: 'Archived. Its links no longer open.',
}

async function changeStatus(next) {
  if (waitForUploads()) return
  const current = record.value.status
  const url = `${siteUrl.value}/${model.slug.trim() || record.value.slug}`
  let question = null
  if (next === 'published') {
    question = { title: 'Publish this invitation?', message: `Anyone with the link can open it:\n${url}`, confirmLabel: 'Publish' }
  } else if (next === 'archived') {
    question = {
      title: 'Archive this invitation?',
      message: 'The invitation link and the preview link stop working. You can restore it later.',
      confirmLabel: 'Archive',
      tone: 'danger',
    }
  } else if (current === 'published') {
    question = {
      title: 'Unpublish this invitation?',
      message: 'Guests who open the link will see “not found” until it is published again.',
      confirmLabel: 'Unpublish',
      tone: 'danger',
    }
  }
  if (question && !(await confirmAction(question))) return
  if (dirty.value && !(await save({ quiet: true }))) return

  busyAction.value = next
  try {
    const { wedding } = await adminApi.setStatus(props.id, { status: next, revision: record.value.revision })
    record.value = wedding
    toast(STATUS_TOASTS[next] ?? (current === 'published' ? 'Unpublished. The invitation link no longer opens.' : 'Moved to draft.'))
  } catch (error) {
    await handleError(error)
  } finally {
    busyAction.value = ''
  }
}

async function renewPreview() {
  const confirmed = await confirmAction({
    title: 'Replace the preview link?',
    message: 'The current preview link stops working immediately. Send the client the new one.',
    confirmLabel: 'Replace link',
  })
  if (!confirmed) return
  busyAction.value = 'renew'
  try {
    const { wedding } = await adminApi.renewPreviewLink(props.id, { revision: record.value.revision })
    record.value = wedding
    toast('New preview link created. The old one no longer works.')
  } catch (error) {
    await handleError(error)
  } finally {
    busyAction.value = ''
  }
}

async function duplicate() {
  if (waitForUploads()) return
  if (dirty.value && !(await save({ quiet: true }))) return
  busyAction.value = 'duplicate'
  try {
    const { wedding } = await adminApi.duplicateWedding(props.id)
    await router.push({ name: 'admin-wedding-edit', params: { id: wedding.id } })
    toast('Copy created as a draft. Client details and notes were not copied.')
  } catch (error) {
    await handleError(error)
  } finally {
    busyAction.value = ''
  }
}

async function remove() {
  if (waitForUploads()) return
  const confirmed = await confirmAction({
    title: 'Delete this invitation for good?',
    message: `The invitation, its links and all its details${uploadsEnabled.value ? ', and the photos and music uploaded for it,' : ''} are removed. This cannot be undone. To only hide it, archive it instead.`,
    confirmLabel: 'Delete invitation',
    tone: 'danger',
    requireText: record.value.slug,
  })
  if (!confirmed) return
  busyAction.value = 'delete'
  try {
    const result = await adminApi.deleteWedding(props.id)
    leaving = true
    await router.replace({ name: 'admin-weddings' })
    const media = result?.media
    if (media?.failed) {
      toast('Invitation deleted, but some uploaded files could not be removed from Cloudinary. They can be deleted there by hand.', {
        tone: 'error',
        duration: 9000,
      })
    } else if (media?.removed) {
      toast(`Invitation deleted, with ${media.removed} uploaded ${media.removed === 1 ? 'file' : 'files'}`)
    } else {
      toast('Invitation deleted')
    }
  } catch (error) {
    await handleError(error)
  } finally {
    busyAction.value = ''
  }
}

// ---- Leaving with unsaved changes, keyboard shortcut ---------------------------------------------

async function confirmLeave() {
  if (leaving || (!dirty.value && !uploading.value)) return true
  return confirmAction({
    title: 'Leave without saving?',
    message: uploading.value
      ? 'Files are still uploading. Leaving cancels them, and changes not yet saved are lost.'
      : 'Your changes to this invitation have not been saved.',
    confirmLabel: 'Leave without saving',
    cancelLabel: 'Stay',
    tone: 'danger',
  })
}

onBeforeRouteLeave(confirmLeave)
onBeforeRouteUpdate((to, from) => (to.params.id === from.params.id ? true : confirmLeave()))

function onBeforeUnload(event) {
  if (!dirty.value && !uploading.value) return
  event.preventDefault()
  event.returnValue = ''
}

function onKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    if (dirty.value) save()
  }
}

// ---- Section navigation --------------------------------------------------------------------------

const sections = computed(() => [
  ...editorSections(eventType.value).map((section) => ({ ...section, errors: form.errorCount(section.prefixes) })),
  ...(isAdmin.value ? [{ id: 'sec-danger', title: 'Delete', errors: 0 }] : []),
])
const activeSection = ref(EDITOR_SECTIONS[0].id)

function jump(id) {
  const element = document.getElementById(id)
  if (!element) return
  element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  activeSection.value = id
}

let scrollFrame = 0
function onScroll() {
  cancelAnimationFrame(scrollFrame)
  scrollFrame = requestAnimationFrame(() => {
    let current = EDITOR_SECTIONS[0].id
    for (const { id } of sections.value) {
      const element = document.getElementById(id)
      if (element && element.getBoundingClientRect().top < 200) current = id
    }
    activeSection.value = current
  })
}

onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', onScroll)
  cancelAnimationFrame(scrollFrame)
})

const slugLocked = computed(() => !['draft', 'review'].includes(record.value?.status))
const siteHost = computed(() => siteUrl.value.replace(/^https?:\/\//, ''))
const coupleNames = computed(() => headline(record.value?.content))
</script>

<template>
  <div v-if="loading" class="adm-muted mx-auto flex max-w-6xl items-center gap-3 px-4 py-10">
    <span class="adm-spinner" aria-hidden="true" /> Loading invitation…
  </div>

  <div v-else-if="loadError" class="mx-auto max-w-2xl px-4 py-10">
    <div class="adm-card p-6 text-center">
      <h1 class="text-[1.2rem] font-bold">
        {{ loadError.status === 404 ? 'This invitation no longer exists' : 'The invitation could not be opened' }}
      </h1>
      <p class="adm-muted mt-2">
        {{ loadError.status === 404 ? 'It may have been deleted by someone else.' : loadError.message }}
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2">
        <RouterLink :to="{ name: 'admin-weddings' }" class="adm-btn">All invitations</RouterLink>
        <button v-if="loadError.status !== 404" type="button" class="adm-btn adm-btn--primary" @click="load">Try again</button>
      </div>
    </div>
  </div>

  <template v-else-if="record">
    <!-- Toolbar: always shows whether there is something to save. -->
    <div class="sticky top-14 z-30 border-b border-[#e4ded6] bg-[#f6f4f1]">
      <div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <RouterLink
          :to="{ name: 'admin-weddings' }"
          class="adm-btn adm-btn--ghost adm-btn--small adm-btn--icon"
          aria-label="All invitations"
          title="All invitations"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </RouterLink>
        <div class="min-w-0 flex-1">
          <h1 class="truncate text-[1.05rem] leading-tight font-bold">{{ coupleNames }}</h1>
          <div class="mt-0.5 flex items-center gap-2 text-[0.8rem]">
            <StatusBadge :status="record.status" />
            <span v-if="saving" class="adm-muted">Saving…</span>
            <span v-else-if="uploading" class="flex items-center gap-1.5 font-semibold text-[#92400e]">
              <span class="adm-spinner h-3 w-3" aria-hidden="true" />{{ uploadingText }}
            </span>
            <span v-else-if="dirty" class="font-semibold text-[#92400e]">Unsaved changes</span>
            <span v-else class="adm-muted">All changes saved</span>
          </div>
        </div>
        <button type="submit" form="wedding-form" class="adm-btn adm-btn--primary" :disabled="!dirty || saving || uploading > 0">
          <span v-if="saving" class="adm-spinner" aria-hidden="true" />
          <span>Save<span class="hidden sm:inline"> changes</span></span>
        </button>
      </div>
      <nav class="overflow-x-auto border-t border-[#ece7e0] lg:hidden" aria-label="Sections">
        <div class="mx-auto flex w-max gap-1 px-4 py-1.5">
          <button
            v-for="section in sections"
            :key="section.id"
            type="button"
            class="rounded-full px-3 py-1 text-[0.8rem] font-semibold whitespace-nowrap"
            :class="activeSection === section.id ? 'bg-[#7a1828] text-white' : 'text-[#6b625b]'"
            @click="jump(section.id)"
          >
            {{ section.title }}<span v-if="section.errors" class="ml-1 text-[#b42318]" :class="{ 'text-white': activeSection === section.id }">
              ({{ section.errors }})</span
            >
          </button>
        </div>
      </nav>
    </div>

    <div class="mx-auto max-w-6xl px-4 lg:grid lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-8">
      <nav class="sticky top-36 hidden self-start py-6 lg:block" aria-label="Sections">
        <ul class="space-y-0.5">
          <li v-for="section in sections" :key="section.id">
            <button
              type="button"
              class="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[0.9rem]"
              :class="
                activeSection === section.id ? 'bg-white font-semibold shadow-sm' : 'text-[#6b625b] hover:bg-white/60'
              "
              :aria-current="activeSection === section.id ? 'true' : undefined"
              @click="jump(section.id)"
            >
              {{ section.title }}
              <span
                v-if="section.errors"
                class="rounded-full bg-[#fdf1f0] px-1.5 text-[0.75rem] font-bold text-[#b42318]"
                :aria-label="`${section.errors} problems`"
              >
                {{ section.errors }}
              </span>
            </button>
          </li>
        </ul>
      </nav>

      <form id="wedding-form" class="min-w-0 space-y-5 py-6" novalidate @submit.prevent="onSubmit">
        <div v-if="conflict" id="edit-conflict" class="adm-notice adm-notice--warning" role="alert">
          <p class="font-semibold">Someone else saved this invitation while you were editing.</p>
          <p class="mt-1">Your changes have not been saved yet. Choose which version to keep.</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="adm-btn adm-btn--small" @click="resolveConflict(false)">Load their version</button>
            <button type="button" class="adm-btn adm-btn--small adm-btn--primary" @click="resolveConflict(true)">
              Save mine over it
            </button>
          </div>
        </div>

        <div
          v-if="problems.length"
          ref="summary"
          tabindex="-1"
          class="adm-notice adm-notice--error outline-none"
          role="alert"
          aria-labelledby="edit-problems-title"
        >
          <p id="edit-problems-title" class="font-semibold">
            Not saved. {{ problems.length === 1 ? 'One field needs' : `${problems.length} fields need` }} attention:
          </p>
          <ul class="mt-2 space-y-1">
            <li v-for="problem in problems" :key="problem.path">
              <button type="button" class="text-left underline underline-offset-2" @click="goTo(problem.targetId)">
                <span v-if="problem.where" class="font-semibold">{{ problem.where }}:</span>
                {{ problem.message }}
              </button>
            </li>
          </ul>
        </div>

        <StatusPanel
          :record="record"
          :site-url="siteUrl"
          :busy-action="busyAction"
          :uploading="uploading > 0"
          :dirty="dirty"
          @status="changeStatus"
          @renew-preview="renewPreview"
          @duplicate="duplicate"
        />

        <FormSection
          id="sec-client"
          title="Type, link & client"
          description="The kind of event, the invitation's address, and details the team keeps. Client details and notes are never shown to guests."
        >
          <div class="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <SelectField
              path="content.eventType"
              label="Event type"
              :options="EVENT_TYPE_OPTIONS"
              default-value="wedding"
              required
              hint="Sets the entrance doors, colours and wording guests see. Names entered for another type are kept."
            />
            <button type="button" class="adm-btn mb-6" :disabled="form.isReadOnly.value" @click="useStartingTexts">
              Use starting texts for this type
            </button>
          </div>
          <TextField
            path="slug"
            label="Link name"
            :readonly="slugLocked"
            :maxlength="80"
            :hint="
              slugLocked
                ? 'Locked: the link can only change while the invitation is a draft or in client review.'
                : `${siteHost}/${model.slug || '…'} · Lower-case letters, numbers and hyphens. Can change until published.`
            "
          />
          <div class="grid gap-4 sm:grid-cols-3">
            <TextField path="client.name" label="Client name" autocomplete="off" />
            <TextField
              path="client.phone"
              label="Client phone"
              type="tel"
              inputmode="tel"
              hint="With country code, e.g. 91 98765 43210"
            />
            <TextField path="client.email" label="Client email" type="email" inputmode="email" />
          </div>
          <TextField path="notes" label="Internal notes" :rows="3" hint="Only the team sees these." />
        </FormSection>

        <ContentSections :time-zone="form.timeZone.value" :event-type="eventType" />

        <section v-if="isAdmin" id="sec-danger" class="adm-card scroll-mt-44 border-[#f4c7c2] p-4 sm:p-6 lg:scroll-mt-32">
          <h2 class="text-[1.1rem] font-bold text-[#b42318]">Delete</h2>
          <p class="adm-muted mt-1 text-[0.9rem]">
            Permanently removes this invitation and its links{{ uploadsEnabled ? ', and its uploaded photos and music' : '' }}. To
            only hide it, archive it instead. Only admins can delete.
          </p>
          <button type="button" class="adm-btn adm-btn--danger mt-4" :disabled="Boolean(busyAction) || uploading > 0" @click="remove">
            <span v-if="busyAction === 'delete'" class="adm-spinner" aria-hidden="true" />
            Delete invitation…
          </button>
        </section>
      </form>
    </div>
  </template>
</template>
