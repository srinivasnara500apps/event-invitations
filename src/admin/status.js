/** How each wedding status is named and explained in the admin panel. */
export const STATUS_INFO = Object.freeze({
  draft: { label: 'Draft', description: 'Being prepared. Only the team and the preview link can see it.' },
  review: { label: 'Client review', description: 'Sent to the client to check through the private preview link.' },
  published: { label: 'Published', description: 'Live: anyone with the invitation link can open it.' },
  archived: { label: 'Archived', description: 'Hidden. The invitation and preview links no longer open.' },
})

export function statusLabel(status) {
  return STATUS_INFO[status]?.label ?? status
}
