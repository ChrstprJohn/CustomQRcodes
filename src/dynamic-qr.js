import { loadSupabase } from './auth'
import { frameQrPreview } from './qr-preview-framing'

const fields = 'id, owner_id, slug, name, destination_url, artwork_path'
const artworkBucket = 'qr-artwork'
const imageCacheKey = 'brandqr:qr-image-urls'
const signedUrlLifetime = 900
const qrOrigin = new URL(import.meta.env.VITE_QR_ORIGIN || 'https://brandqr-self.vercel.app').origin
const previewOrigin = btoa(qrOrigin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

export function qrUrl(slug, path) {
  return new URL(`/${path}/${slug}`, qrOrigin).href
}

export function draftQrSlug(id) {
  return id.replaceAll('-', '').slice(0, 16)
}

export function qrPreviewPath(qr) {
  return `${qr.owner_id}/${qr.id}/preview-${previewOrigin}.png`
}

export function qrDisplayPreviewPath(qr) {
  return `${qr.owner_id}/${qr.id}/display-preview-${previewOrigin}.png`
}

function readQrImageCache() {
  try {
    const entries = JSON.parse(sessionStorage.getItem(imageCacheKey) || '[]')
    return new Map(entries.filter(([, entry]) => entry.expiresAt > Date.now()))
  } catch {
    return new Map()
  }
}

function writeQrImageCache(cache) {
  try {
    sessionStorage.setItem(imageCacheKey, JSON.stringify([...cache]))
  } catch {
    // The preview can still load when tab storage is unavailable.
  }
}

export function forgetQrImageUrl(path, url) {
  const cache = readQrImageCache()
  if (!cache.has(path) || (url && cache.get(path).url !== url)) return
  cache.delete(path)
  writeQrImageCache(cache)
}

export async function getQrImageUrls(codes) {
  const paths = [...new Set(codes.flatMap(qr => [qrDisplayPreviewPath(qr), qrPreviewPath(qr), qr.artwork_path].filter(Boolean)))]
  const cache = readQrImageCache()
  const missing = paths.filter(path => !cache.has(path))
  if (missing.length) {
    const startedAt = Date.now()
    const client = await loadSupabase()
    const { data, error } = await client.storage.from(artworkBucket).createSignedUrls(missing, signedUrlLifetime)
    if (error && !paths.some(path => cache.has(path))) throw error
    if (!error) {
      const signedUrls = new Map(data.map(image => [image.path, image.signedUrl]))
      const latest = readQrImageCache()
      for (const path of missing) {
        const url = signedUrls.get(path) || null
        const entry = { url, expiresAt: startedAt + (url ? signedUrlLifetime - 60 : 30) * 1000 }
        latest.set(path, entry)
        cache.set(path, entry)
      }
      writeQrImageCache(latest)
    }
  }
  return new Map(paths.flatMap(path => {
    const url = cache.get(path)?.url
    return url ? [[path, url]] : []
  }))
}

async function uploadQrPreview(path, canvas) {
  const file = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!file) throw new Error('The QR preview could not be saved.')
  const client = await loadSupabase()
  const { error } = await client.storage.from(artworkBucket).upload(path, file, { upsert: true })
  if (error) throw error
  forgetQrImageUrl(path)
}

export function saveQrDisplayPreview(qr, canvas) {
  return uploadQrPreview(qrDisplayPreviewPath(qr), canvas)
}

export async function saveQrPreview(qr, canvas) {
  await uploadQrPreview(qrPreviewPath(qr), canvas)
  const framed = frameQrPreview(canvas)
  if (framed) {
    await saveQrDisplayPreview(qr, framed).catch(() => {
      // The original stays available if the display variant cannot be uploaded.
    })
  }
}

export async function createWebsiteQr(id, destination) {
  const client = await loadSupabase()
  const { data, error } = await client.from('qr_codes')
    .upsert({ id, name: new URL(destination).hostname, destination_url: destination },
      { onConflict: 'id', ignoreDuplicates: true, defaultToNull: false })
    .select(fields)
  if (error) throw error
  if (data.length) return data[0]
  const { data: existing, error: lookupError } = await client.from('qr_codes').select(fields).eq('id', id).single()
  if (lookupError) throw lookupError
  return existing
}

export async function saveQrArtwork(qr, art) {
  const client = await loadSupabase()
  const file = art.file || await new Promise(resolve => art.image.toBlob(resolve, 'image/webp'))
  if (!file) throw new Error('Artwork could not be prepared.')
  const path = `${qr.owner_id}/${qr.id}/artwork.${file.type.split('/')[1]}`
  const { error: uploadError } = await client.storage.from(artworkBucket).upload(path, file, { upsert: true })
  if (uploadError) throw uploadError
  forgetQrImageUrl(path)
  const { error } = await client.from('qr_codes').update({ artwork_path: path }).eq('id', qr.id).select('id').single()
  if (error) throw error
}

export async function listWebsiteQrs(signal) {
  const { data, error } = await (await loadSupabase()).from('qr_codes').select(fields).order('created_at', { ascending: false }).abortSignal(signal)
  if (error) throw error
  return data
}

export async function getWebsiteQr(slug, signal) {
  const { data, error } = await (await loadSupabase()).from('qr_codes').select(fields).eq('slug', slug).abortSignal(signal).maybeSingle()
  if (error) throw error
  return data
}

export async function getQrScanCounts(id, signal) {
  const { data, error } = await (await loadSupabase()).rpc('get_qr_scan_counts', { p_qr_id: id }).abortSignal(signal).single()
  if (error) throw error
  return data
}

export async function getQrScanHistory(id, signal) {
  const now = new Date()
  const day = 24 * 60 * 60 * 1000
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const history = Array.from({ length: 7 }, (_, index) => ({
    date: new Date(today - (6 - index) * day).toISOString().slice(0, 10),
    scans: 0,
  }))
  const byDate = new Map(history.map(point => [point.date, point]))
  const client = await loadSupabase()
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from('qr_scans').select('scanned_at')
      .eq('qr_code_id', id).gte('scanned_at', history[0].date + 'T00:00:00Z')
      .lte('scanned_at', now.toISOString()).order('id').range(offset, offset + pageSize - 1).abortSignal(signal)
    if (error) throw error
    for (const { scanned_at: scannedAt } of data) {
      const point = byDate.get(new Date(scannedAt).toISOString().slice(0, 10))
      if (point) point.scans++
    }
    if (data.length < pageSize) return history
  }
}

export async function updateWebsiteQr(id, destination) {
  const { data, error } = await (await loadSupabase()).from('qr_codes')
    .update({ destination_url: destination }).eq('id', id).select(fields).single()
  if (error) throw error
  return data
}

export async function deleteWebsiteQr(qr, confirmation) {
  const client = await loadSupabase()
  const { data: started, error: startError } = await client.rpc('begin_qr_deletion', {
    p_qr_id: qr.id, p_confirmation: confirmation,
  })
  if (startError) throw startError
  const folder = `${qr.owner_id}/${qr.id}`
  if (started) {
    const storage = client.storage.from(artworkBucket)
    const folders = [folder]
    const files = []
    const limit = 100
    while (folders.length) {
      const path = folders.pop()
      for (let offset = 0; ; offset += limit) {
        const { data, error } = await storage.list(path, { limit, offset, sortBy: { column: 'name', order: 'asc' } })
        if (error) throw error
        for (const item of data) (item.id === null ? folders : files).push(`${path}/${item.name}`)
        if (data.length < limit) break
      }
    }
    for (let offset = 0; offset < files.length; offset += limit) {
      const { error } = await storage.remove(files.slice(offset, offset + limit))
      if (error) throw error
    }
    const { error } = await client.rpc('finish_qr_deletion', { p_qr_id: qr.id })
    if (error) throw error
  }
  const cache = readQrImageCache()
  for (const path of cache.keys()) {
    if (path.startsWith(folder + '/')) cache.delete(path)
  }
  writeQrImageCache(cache)
}
