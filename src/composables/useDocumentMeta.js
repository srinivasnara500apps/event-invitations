import { onScopeDispose, toValue, watchEffect } from 'vue'

function getDescriptionTag() {
  return document.querySelector('meta[name="description"]')
}

/** Keeps the tab title and meta description in sync with the open invitation. */
export function useDocumentMeta(metaSource) {
  if (typeof document === 'undefined') return
  const originalTitle = document.title
  const originalDescription = getDescriptionTag()?.getAttribute('content') ?? ''

  watchEffect(() => {
    const meta = toValue(metaSource)
    if (!meta) return
    if (meta.title) document.title = meta.title
    if (meta.description) getDescriptionTag()?.setAttribute('content', meta.description)
  })

  onScopeDispose(() => {
    document.title = originalTitle
    getDescriptionTag()?.setAttribute('content', originalDescription)
  })
}
