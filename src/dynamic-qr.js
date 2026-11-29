import { loadSupabase } from './auth'

const fields = 'id, owner_id, slug, name, destination_url, artwork_path'
const artworkBucket = 'qr-artwork'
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

export async function getQrImageUrls(codes) {
  const paths = codes.flatMap(qr => [qrPreviewPath(qr), qr.artwork_path].filter(Boolean))
  if (!paths.length) return new Map()
  const client = await loadSupabase()
  const { data, error } = await client.storage.from(artworkBucket).createSignedUrls(paths, 900)
  if (error) throw error
  return new Map(data.filter(image => image.signedUrl).map(image => [image.path, image.signedUrl]))
}

export async function saveQrPreview(qr, canvas) {
  const file = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!file) throw new Error('The QR preview could not be saved.')
  const client = await loadSupabase()
  const { error } = await client.storage.from(artworkBucket).upload(qrPreviewPath(qr), file, { upsert: true })
  if (error) throw error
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

export async function updateWebsiteQr(id, destination) {
  const { data, error } = await (await loadSupabase()).from('qr_codes')
    .update({ destination_url: destination }).eq('id', id).select(fields).single()
  if (error) throw error
  return data
}
