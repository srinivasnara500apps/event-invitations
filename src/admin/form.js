import { computed, inject, provide, reactive } from 'vue'

/**
 * Form plumbing for the admin panel. A form provides its model once; each field names the value it
 * edits by a dotted path ("content.groom.displayName", "content.functions.0.start"). The same paths
 * come back from the server with validation problems, so every message lands next to its field.
 */

const FORM = Symbol('admin-form')

function segments(path) {
  return path.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part))
}

export function getByPath(root, path) {
  let node = root
  for (const key of segments(path)) {
    if (node === null || node === undefined) return undefined
    node = node[key]
  }
  return node
}

/** Sets a value, creating missing objects along the way. */
export function setByPath(root, path, value) {
  const keys = segments(path)
  let node = root
  keys.slice(0, -1).forEach((key, index) => {
    if (node[key] === null || typeof node[key] !== 'object') node[key] = typeof keys[index + 1] === 'number' ? [] : {}
    node = node[key]
  })
  node[keys.at(-1)] = value
}

/** The element id for a field path: "content.functions.0.start" -> "f-content-functions-0-start". */
export function fieldId(path) {
  return `f-${path.replace(/[^A-Za-z0-9]+/g, '-')}`
}

/**
 * @param {object} options
 * @param {object} options.model reactive object holding everything the form edits
 * @param {() => string} [options.timeZone] time zone used by date-time fields
 * @param {() => boolean} [options.isReadOnly]
 */
export function provideForm({ model, timeZone = () => 'Asia/Kolkata', isReadOnly = () => false }) {
  const errors = reactive({})

  const form = {
    model,
    errors,
    timeZone: computed(timeZone),
    isReadOnly: computed(isReadOnly),
    setErrors(list) {
      this.clearErrors()
      for (const { path, message } of list) {
        if (!(path in errors)) errors[path] = message
      }
    },
    clearErrors(prefix = '') {
      for (const path of Object.keys(errors)) {
        if (!prefix || path === prefix || path.startsWith(`${prefix}.`)) delete errors[path]
      }
    },
    errorCount(prefixes) {
      return Object.keys(errors).filter((path) => prefixes.some((p) => path === p || path.startsWith(`${p}.`))).length
    },
  }
  provide(FORM, form)
  return form
}

export function useForm() {
  const form = inject(FORM, null)
  if (!form) throw new Error('Admin form fields must be used inside a form that calls provideForm().')
  return form
}

/** The value, error and element ids for one field. */
export function useField(props) {
  const form = useForm()
  const id = computed(() => fieldId(props.path))
  const value = computed({
    get: () => getByPath(form.model, props.path),
    set: (next) => {
      setByPath(form.model, props.path, next)
      if (props.path in form.errors) delete form.errors[props.path]
    },
  })
  const error = computed(() => form.errors[props.path] ?? '')
  const describedBy = computed(() =>
    [props.hint ? `${id.value}-hint` : '', error.value ? `${id.value}-error` : ''].filter(Boolean).join(' ') || undefined,
  )
  return { form, id, value, error, describedBy }
}

/** Stable keys for list rows (some rows, such as host families, have no id of their own). */
const rowKeys = new WeakMap()
let nextRowKey = 1
export function rowKey(row) {
  if (row === null || typeof row !== 'object') return String(row)
  if (!rowKeys.has(row)) rowKeys.set(row, `row-${nextRowKey++}`)
  return rowKeys.get(row)
}

/** An 8-character id for a new list row, in the format the server keeps. */
export function newRowId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('')
}
