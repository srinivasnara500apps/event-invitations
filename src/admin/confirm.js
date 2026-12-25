import { shallowRef } from 'vue'

/**
 * One confirmation dialog for the whole admin panel, opened with `await confirmAction({...})`.
 * Rendered by ConfirmDialog in the admin layout.
 */
export const pendingConfirm = shallowRef(null)

/**
 * @param {object} options
 * @param {string} options.title
 * @param {string} [options.message]
 * @param {string} [options.confirmLabel]
 * @param {string} [options.cancelLabel]
 * @param {'primary'|'danger'} [options.tone]
 * @param {string} [options.requireText] the person must type this exactly to confirm (for deleting)
 * @returns {Promise<boolean>}
 */
export function confirmAction(options) {
  // A second request replaces the first, which counts as cancelled.
  pendingConfirm.value?.resolve(false)
  return new Promise((resolve) => {
    pendingConfirm.value = {
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
      tone: 'primary',
      ...options,
      resolve: (answer) => {
        pendingConfirm.value = null
        resolve(answer)
      },
    }
  })
}
