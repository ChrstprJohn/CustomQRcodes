import React, { useEffect, useState } from 'react'
import { ArrowDownToLine } from 'lucide-react'
import { getQrImageUrls, qrPreviewPath, qrUrl } from './dynamic-qr'

export function useQrImages(codes) {
  const [images, setImages] = useState(null)
  useEffect(() => {
    if (!codes?.length) return
    let active = true
    getQrImageUrls(codes).catch(() => new Map()).then(urls => {
      if (active) setImages(urls)
    })
    return () => { active = false }
  }, [codes])
  return images
}

async function recreatePreview(slug, artwork) {
  const { defaults, renderQR } = await import('./qr')
  const canvas = document.createElement('canvas')
  const scanLink = qrUrl(slug, 'r')
  if (artwork) {
    try {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = artwork
      await image.decode()
      renderQR(canvas, scanLink, image, 'Logo', 'Card', defaults, 320)
      return canvas.toDataURL()
    } catch {
      // The QR link still renders if the private artwork cannot be loaded.
    }
  }
  renderQR(canvas, scanLink, null, 'Classic', 'Card', defaults, 320)
  return canvas.toDataURL()
}

export function QrPreviewImage({ qr, images, detail = false }) {
  const [brokenUrl, setBrokenUrl] = useState(null)
  const [recreated, setRecreated] = useState(null)
  const signedUrl = images?.get(qrPreviewPath(qr))
  const saved = signedUrl !== brokenUrl ? signedUrl : undefined
  const artwork = images?.get(qr.artwork_path)
  const loading = images === null
  useEffect(() => {
    if (loading || saved) return
    let active = true
    recreatePreview(qr.slug, artwork).then(url => {
      if (active) setRecreated(url)
    }).catch(() => {})
    return () => { active = false }
  }, [loading, saved, artwork, qr.slug])

  const size = detail ? 224 : 64
  const src = saved || recreated
  const filename = `brandqr-${qr.slug}.png`
  let downloadUrl = src
  if (detail && saved) {
    const attachment = new URL(saved)
    attachment.searchParams.set('download', filename)
    downloadUrl = attachment.href
  }

  return <>
    <div className={'account-qr-preview' + (detail ? ' account-qr-preview-large' : '')}>
      {src && <img src={src} width={size} height={size} alt={detail ? `QR code for ${qr.name}` : ''}
        loading={detail ? 'eager' : 'lazy'} decoding="async" onError={saved ? () => setBrokenUrl(saved) : undefined} />}
    </div>
    {detail && downloadUrl && <a className="secondary-pill account-qr-download" href={downloadUrl} download={filename}>
      <ArrowDownToLine size={16} aria-hidden="true" /> Download PNG
    </a>}
  </>
}
