<script setup>
import { computed } from 'vue'
import FormSection from '../components/FormSection.vue'
import LinkCard from '../components/LinkCard.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { STATUS_INFO } from '../status'
import { formatRelative } from '../utils/time'

/** Where the wedding is in its life (draft → client review → published), and its two links. */
const props = defineProps({
  record: { type: Object, required: true },
  siteUrl: { type: String, required: true },
  busyAction: { type: String, default: '' },
  dirty: { type: Boolean, default: false },
  /** Files are still uploading: status changes and copies wait for them. */
  uploading: { type: Boolean, default: false },
})

const emit = defineEmits(['status', 'renew-preview', 'duplicate'])

const status = computed(() => props.record.status)
const publicUrl = computed(() => `${props.siteUrl}/${props.record.slug}`)
const previewUrl = computed(() => `${props.siteUrl}/preview/${props.record.previewToken}`)
const busy = computed(() => Boolean(props.busyAction) || props.uploading)

/** The actions offered from each status, most likely next step first. */
const actions = computed(() => {
  switch (status.value) {
    case 'draft':
      return [
        { status: 'review', label: 'Send for client review', kind: 'primary' },
        { status: 'published', label: 'Publish now' },
        { status: 'archived', label: 'Archive', kind: 'ghost' },
      ]
    case 'review':
      return [
        { status: 'published', label: 'Publish', kind: 'primary' },
        { status: 'draft', label: 'Back to draft' },
        { status: 'archived', label: 'Archive', kind: 'ghost' },
      ]
    case 'published':
      return [
        { status: 'draft', label: 'Unpublish', kind: 'danger' },
        { status: 'archived', label: 'Archive', kind: 'ghost' },
      ]
    default:
      return [{ status: 'draft', label: 'Restore as draft', kind: 'primary' }]
  }
})

const buttonClass = (kind) =>
  ({ primary: 'adm-btn--primary', danger: 'adm-btn--danger', ghost: 'adm-btn--ghost' })[kind] ?? ''

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : '')
</script>

<template>
  <FormSection id="sec-status" title="Status & sharing">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <StatusBadge :status="status" />
      <p class="adm-muted text-[0.92rem]">{{ STATUS_INFO[status]?.description }}</p>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="action in actions"
        :key="action.status"
        type="button"
        class="adm-btn"
        :class="buttonClass(action.kind)"
        :disabled="busy"
        @click="emit('status', action.status)"
      >
        <span v-if="busyAction === action.status" class="adm-spinner" aria-hidden="true" />
        {{ action.label }}
      </button>
      <button type="button" class="adm-btn sm:ml-auto" :disabled="busy" @click="emit('duplicate')">
        <span v-if="busyAction === 'duplicate'" class="adm-spinner" aria-hidden="true" />
        Duplicate
      </button>
    </div>
    <p v-if="uploading" class="adm-notice adm-notice--info">Files are uploading. Status changes and copies wait until they finish.</p>
    <p v-else-if="dirty" class="adm-notice adm-notice--warning">
      You have unsaved changes. The links below show the last saved version; changing the status saves first.
    </p>

    <div class="grid gap-3 xl:grid-cols-2">
      <LinkCard
        title="Client preview link"
        :url="previewUrl"
        description="Private link for the client to check everything before it goes live. Keeps working after publishing."
        whatsapp-text="Namaste! Here is the preview of your wedding invitation. Please check every detail and let us know if anything should change."
        :disabled="status === 'archived'"
        disabled-reason="Archived weddings cannot be previewed. Restore it first."
      >
        <template #actions>
          <button type="button" class="adm-btn adm-btn--small adm-btn--ghost" :disabled="busy" @click="emit('renew-preview')">
            <span v-if="busyAction === 'renew'" class="adm-spinner" aria-hidden="true" />
            Replace link
          </button>
        </template>
      </LinkCard>

      <LinkCard
        title="Invitation link"
        :url="publicUrl"
        description="The link guests receive."
        whatsapp-text="Your wedding invitation is live! Share this link with your family and friends."
        :disabled="status !== 'published'"
        disabled-reason="Guests see “not found” at this link until the wedding is published."
      >
        <template #badge>
          <span v-if="status === 'published'" class="text-[0.8rem] font-semibold text-[#1a7f45]">● Live</span>
          <span v-else class="adm-muted text-[0.8rem] font-semibold">Not live</span>
        </template>
      </LinkCard>
    </div>

    <dl class="adm-muted grid gap-x-6 gap-y-1 text-[0.85rem] sm:grid-cols-3">
      <div>
        <dt class="inline font-semibold">Created</dt>
        <dd class="inline">
          {{ formatDate(record.createdAt) }}<template v-if="record.createdBy"> by {{ record.createdBy.name }}</template>
        </dd>
      </div>
      <div>
        <dt class="inline font-semibold">Last change</dt>
        <dd class="inline">
          <time :datetime="record.updatedAt" :title="formatDate(record.updatedAt)">{{ formatRelative(record.updatedAt) }}</time
          ><template v-if="record.updatedBy"> by {{ record.updatedBy.name }}</template>
        </dd>
      </div>
      <div v-if="record.publishedAt">
        <dt class="inline font-semibold">Published</dt>
        <dd class="inline">{{ formatDate(record.publishedAt) }}</dd>
      </div>
    </dl>
  </FormSection>
</template>
