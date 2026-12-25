<script setup>
import { computed, nextTick, reactive } from 'vue'
import { fieldId, getByPath, rowKey, setByPath, useForm } from '../form'
import { confirmAction } from '../confirm'
import { isBlank } from '../utils/blank'

/**
 * Rows the staff can add, remove and reorder (functions, photos, RSVP contacts…).
 * Each row's fields are given by the default slot, which receives the row's path.
 */
const props = defineProps({
  path: { type: String, required: true },
  /** (row, index) => title shown on the row's header */
  itemLabel: { type: Function, required: true },
  /** () => a new, empty row */
  newItem: { type: Function, required: true },
  addLabel: { type: String, default: 'Add' },
  emptyText: { type: String, default: 'Nothing added yet.' },
  max: { type: Number, default: 50 },
  /** Lists longer than this start with their rows folded. */
  foldAfter: { type: Number, default: 3 },
})

const form = useForm()
const rows = computed(() => getByPath(form.model, props.path) ?? [])
const toggled = reactive(new Map())

function isOpen(row, index) {
  if (form.errorCount([`${props.path}.${index}`]) > 0) return true
  const key = rowKey(row)
  return toggled.has(key) ? toggled.get(key) : rows.value.length <= props.foldAfter
}

function toggle(row, index) {
  toggled.set(rowKey(row), !isOpen(row, index))
}

function list() {
  if (!Array.isArray(getByPath(form.model, props.path))) setByPath(form.model, props.path, [])
  return getByPath(form.model, props.path)
}

async function add() {
  const items = list()
  if (items.length >= props.max) return
  items.push(props.newItem())
  const index = items.length - 1
  toggled.set(rowKey(items[index]), true)
  await nextTick()
  document.getElementById(fieldId(`${props.path}.${index}`))?.querySelector('input, select, textarea')?.focus()
}

function move(index, offset) {
  const items = list()
  const target = index + offset
  if (target < 0 || target >= items.length) return
  const [row] = items.splice(index, 1)
  items.splice(target, 0, row)
  // Error messages are tied to row positions, which have just changed.
  form.clearErrors(props.path)
}

async function remove(index) {
  const items = list()
  const row = items[index]
  const { id, ...rest } = row ?? {}
  if (!isBlank(rest)) {
    const confirmed = await confirmAction({
      title: `Remove “${props.itemLabel(row, index)}”?`,
      message: 'The row disappears when you save. Until then, you can still leave without saving to keep it.',
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (!confirmed) return
  }
  items.splice(index, 1)
  form.clearErrors(props.path)
}
</script>

<template>
  <div class="space-y-3">
    <p v-if="form.errors[path]" class="adm-error mt-0">{{ form.errors[path] }}</p>

    <p v-if="!rows.length" class="rounded-lg border border-dashed border-[#cfc6bb] px-4 py-5 text-center adm-muted">
      {{ emptyText }}
    </p>

    <div
      v-for="(row, index) in rows"
      :id="fieldId(`${path}.${index}`)"
      :key="rowKey(row)"
      class="rounded-xl border border-[#e4ded6] bg-[#fcfbf9]"
      :class="{ 'border-[#f4c7c2]': form.errorCount([`${path}.${index}`]) > 0 }"
    >
      <div class="flex items-center gap-1 py-1.5 pr-1.5 pl-3">
        <button
          type="button"
          class="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-left"
          :aria-expanded="isOpen(row, index)"
          @click="toggle(row, index)"
        >
          <svg
            class="h-3.5 w-3.5 flex-none transition-transform"
            :class="{ 'rotate-90': isOpen(row, index) }"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            aria-hidden="true"
          >
            <path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="adm-muted text-[0.8rem] tabular-nums">{{ index + 1 }}.</span>
          <!-- Optional extra in the row's header, such as a photo thumbnail. -->
          <slot name="summary" :item="row" :index="index" />
          <span class="truncate font-semibold">{{ itemLabel(row, index) }}</span>
          <span
            v-if="form.errorCount([`${path}.${index}`]) > 0"
            class="ml-1 rounded-full bg-[#fdf1f0] px-2 text-[0.72rem] font-semibold text-[#b42318]"
          >
            Needs attention
          </span>
        </button>
        <template v-if="!form.isReadOnly.value">
          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--small adm-btn--icon"
            :disabled="index === 0"
            :aria-label="`Move ${itemLabel(row, index)} up`"
            title="Move up"
            @click="move(index, -1)"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m6 15 6-6 6 6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--small adm-btn--icon"
            :disabled="index === rows.length - 1"
            :aria-label="`Move ${itemLabel(row, index)} down`"
            title="Move down"
            @click="move(index, 1)"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--small adm-btn--icon text-[#b42318]"
            :aria-label="`Remove ${itemLabel(row, index)}`"
            title="Remove"
            @click="remove(index)"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </template>
      </div>
      <div v-show="isOpen(row, index)" class="border-t border-[#ece7e0] p-3 sm:p-4">
        <slot :item-path="`${path}.${index}`" :item="row" :index="index" />
      </div>
    </div>

    <button
      v-if="!form.isReadOnly.value"
      type="button"
      class="adm-btn"
      :disabled="rows.length >= max"
      @click="add"
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke-linecap="round" />
      </svg>
      {{ addLabel }}
    </button>
    <p v-if="rows.length >= max" class="adm-hint">The most allowed is {{ max }}.</p>
  </div>
</template>
