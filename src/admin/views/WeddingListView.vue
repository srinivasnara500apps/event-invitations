<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { adminApi } from '../api'
import StatusBadge from '../components/StatusBadge.vue'
import { formatRelative, formatWeddingDate } from '../utils/time'
import { useDocumentMeta } from '@/composables/useDocumentMeta'
import { EVENT_TYPE_INFO } from '../../../server/lib/eventTypes.js'

const route = useRoute()
const router = useRouter()

useDocumentMeta(() => ({ title: 'Invitations · Invitations admin' }))

/** Short type names for the list: "Housewarming", not "Housewarming (Gruhapravesam)". */
const typeLabel = (type) => (EVENT_TYPE_INFO[type]?.label ?? 'Wedding').replace(/\s*\(.*\)$/, '')

const FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'review', label: 'Client review' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
]

// Filter and search live in the address, so Back returns to the same list.
const status = computed(() => (FILTERS.some((f) => f.value === route.query.status) ? route.query.status : 'active'))
const query = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const search = ref(query.value)

const weddings = ref([])
const loading = ref(true)
const error = ref(null)
let requestId = 0

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const result = await adminApi.listWeddings({ status: status.value, query: query.value })
    if (id === requestId) weddings.value = result.weddings
  } catch (err) {
    if (id === requestId) error.value = err
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch([status, query], load, { immediate: true })
watch(query, (value) => {
  if (value !== search.value.trim()) search.value = value
})

let searchTimer = null
watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    const q = value.trim()
    if (q !== query.value) router.replace({ query: { ...route.query, q: q || undefined } })
  }, 300)
})
onBeforeUnmount(() => clearTimeout(searchTimer))

function setStatus(value) {
  router.replace({ query: { ...route.query, status: value === 'active' ? undefined : value } })
}

const emptyMessage = computed(() => {
  if (query.value) return `No invitations match “${query.value}”.`
  if (status.value === 'active') return 'No invitations yet. Create the first one.'
  return 'No invitations with this status.'
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 sm:py-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-[1.5rem] font-bold">Invitations</h1>
      <RouterLink :to="{ name: 'admin-wedding-new' }" class="adm-btn adm-btn--primary">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke-linecap="round" />
        </svg>
        New invitation
      </RouterLink>
    </div>

    <div class="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
      <div class="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Filter by status">
        <div class="flex w-max gap-1 rounded-xl border border-[#e4ded6] bg-white p-1">
          <button
            v-for="filter in FILTERS"
            :key="filter.value"
            type="button"
            class="rounded-lg px-3 py-1.5 text-[0.85rem] font-semibold whitespace-nowrap transition-colors"
            :class="status === filter.value ? 'bg-[#7a1828] text-white' : 'text-[#6b625b] hover:bg-[#f3f0ec]'"
            :aria-pressed="status === filter.value"
            @click="setStatus(filter.value)"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>
      <div class="relative md:ml-auto md:w-72">
        <label for="wedding-search" class="sr-only">Search invitations</label>
        <svg
          class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6b625b]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" stroke-linecap="round" />
        </svg>
        <input
          id="wedding-search"
          v-model="search"
          class="adm-input !pl-9"
          type="search"
          placeholder="Search names, occasion, link or client"
          autocomplete="off"
        />
      </div>
    </div>

    <div class="mt-5">
      <div v-if="error" class="adm-notice adm-notice--error flex flex-wrap items-center justify-between gap-3" role="alert">
        <span>{{ error.message }}</span>
        <button type="button" class="adm-btn adm-btn--small" @click="load">Try again</button>
      </div>

      <div v-else-if="loading && !weddings.length" class="adm-card adm-muted flex items-center gap-3 p-6">
        <span class="adm-spinner" aria-hidden="true" /> Loading invitations…
      </div>

      <div v-else-if="!weddings.length" class="adm-card p-8 text-center">
        <p class="adm-muted">{{ emptyMessage }}</p>
        <RouterLink v-if="!query && status === 'active'" :to="{ name: 'admin-wedding-new' }" class="adm-btn adm-btn--primary mt-4">
          New invitation
        </RouterLink>
      </div>

      <ul v-else class="adm-card divide-y divide-[#ece7e0] overflow-hidden" :aria-busy="loading">
        <li v-for="wedding in weddings" :key="wedding.id">
          <RouterLink
            :to="{ name: 'admin-wedding-edit', params: { id: wedding.id } }"
            class="flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-[#faf8f5] sm:flex-row sm:items-center sm:gap-4"
          >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span v-if="wedding.eventType === 'wedding'" class="font-semibold">
                  {{ wedding.groomName || '—' }} <span class="adm-muted font-normal">weds</span> {{ wedding.brideName || '—' }}
                </span>
                <span v-else class="font-semibold">
                  {{ wedding.hostName || '—' }}<span v-if="wedding.eventTitle" class="adm-muted font-normal"> · {{ wedding.eventTitle }}</span>
                </span>
                <StatusBadge :status="wedding.status" />
                <span class="rounded-full border border-[#e4ded6] px-2 py-px text-[0.72rem] font-semibold text-[#6b625b]">
                  {{ typeLabel(wedding.eventType) }}
                </span>
              </div>
              <div class="adm-muted mt-0.5 truncate text-[0.85rem]">
                <span class="adm-mono">/{{ wedding.slug }}</span>
                <template v-if="wedding.clientName"> · Client: {{ wedding.clientName }}</template>
              </div>
            </div>
            <div class="text-[0.85rem] sm:w-56 sm:text-right">
              <div v-if="wedding.muhurtham">{{ formatWeddingDate(wedding.muhurtham, wedding.timeZone) }}</div>
              <div class="adm-muted">
                Updated {{ formatRelative(wedding.updatedAt) }}<template v-if="wedding.updatedBy">
                  by {{ wedding.updatedBy.name }}</template
                >
              </div>
            </div>
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>
