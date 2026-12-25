/**
 * Cloudinary files belonging to weddings: which ones a wedding uses, and removing a deleted wedding's files.
 */

/** Every Cloudinary file (on this cloud) that a wedding's content points to. */
export function collectAssets(content, cloudinary) {
  const found = new Map()
  const visit = (value) => {
    if (typeof value === 'string') {
      const asset = cloudinary.assetFromUrl(value)
      if (asset) found.set(cloudinary.assetKey(asset), asset)
    } else if (Array.isArray(value)) {
      value.forEach(visit)
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(visit)
    }
  }
  visit(content)
  return [...found.values()]
}

/**
 * Deletes the files of a wedding that has just been deleted: everything in its folder (including uploads
 * that were never saved) and any file its content used, except files another wedding still uses
 * (a duplicated wedding shares the original's photos). Only files inside the app's own folder are ever
 * touched, so other files on the Cloudinary account are safe.
 *
 * Never throws: the wedding is already gone, so a Cloudinary problem is reported, not raised.
 * @returns {Promise<{ removed: number, kept: number, failed: number, error?: string }>}
 */
export async function removeWeddingMedia({ weddingId, content, otherContents, cloudinary, logger = console }) {
  try {
    const own = `${cloudinary.weddingFolder(weddingId)}/`
    const candidates = new Map()
    for (const asset of [...(await cloudinary.listAssets(own)), ...collectAssets(content, cloudinary)]) {
      if (asset.publicId.startsWith(`${cloudinary.rootFolder}/`)) candidates.set(cloudinary.assetKey(asset), asset)
    }

    const stillUsed = new Set(otherContents.flatMap((other) => collectAssets(other, cloudinary)).map(cloudinary.assetKey))
    const toDelete = [...candidates.values()].filter((asset) => !stillUsed.has(cloudinary.assetKey(asset)))
    const kept = candidates.size - toDelete.length

    const { deleted, failed } = toDelete.length ? await cloudinary.deleteAssets(toDelete) : { deleted: 0, failed: 0 }
    if (!failed) await cloudinary.deleteFolder(own.slice(0, -1)).catch(() => {})
    if (failed) logger.warn(`[media] ${failed} Cloudinary file(s) of wedding ${weddingId} could not be deleted.`)
    return { removed: deleted, kept, failed }
  } catch (error) {
    logger.warn(`[media] Cleaning up Cloudinary files of wedding ${weddingId} failed: ${error.message}`)
    return { removed: 0, kept: 0, failed: 1, error: error.message }
  }
}
