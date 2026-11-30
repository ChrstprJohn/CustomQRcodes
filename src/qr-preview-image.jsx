import React, { useEffect, useState } from 'react'
import { ArrowDownToLine } from 'lucide-react'
import { forgetQrImageUrl, getQrImageUrls, qrDisplayPreviewPath, qrPreviewPath, qrUrl, saveQrDisplayPreview } from './dynamic-qr'
import { frameQrPreview } from './qr-preview-framing'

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

export function QrPreviewImage({ qr, images, detail = false, caption, onPreview, renderLayout }) {
  const [brokenUrl, setBrokenUrl] = useState(null)
  const [brokenDisplayUrl, setBrokenDisplayUrl] = useState(null)
  const [unreadableUrl, setUnreadableUrl] = useState(null)
  const [recreated, setRecreated] = useState(null)
  const [loadedUrl, setLoadedUrl] = useState(null)
  const [framedUrl, setFramedUrl] = useState(null)
  const normalize = !detail || Boolean(caption || onPreview)
  const displayPath = qrDisplayPreviewPath(qr)
  const signedDisplay = normalize ? images?.get(displayPath) : undefined
  const displayUrl = signedDisplay !== brokenDisplayUrl ? signedDisplay : undefined
  const signedUrl = images?.get(qrPreviewPath(qr))
  const saved = signedUrl !== brokenUrl ? signedUrl : undefined
  const artwork = images?.get(qr.artwork_path)
  const loading = images === null
  useEffect(() => {
    if (loading || saved || (displayUrl && !detail)) return
    let active = true
    recreatePreview(qr.slug, artwork).then(url => {
      if (active) setRecreated(url)
    }).catch(() => { if (active) setRecreated('') })
    return () => { active = false }
  }, [loading, saved, displayUrl, detail, artwork, qr.slug])

  const size = detail ? 224 : 64
  const original = saved || recreated
  const src = displayUrl || framedUrl || original
  const needsFraming = normalize && src === original && src !== unreadableUrl
  const imageLoading = src ? loadedUrl !== src : recreated === null
  const filename = `brandqr-${qr.slug}.png`
  let downloadUrl = original
  if (detail && saved) {
    const attachment = new URL(saved)
    attachment.searchParams.set('download', filename)
    downloadUrl = attachment.href
  }

  const Surface = onPreview ? 'button' : 'span'
  const preview = <Surface className={'account-qr-preview' + (detail ? ' account-qr-preview-large' : '')}
    data-loading={imageLoading || undefined} type={onPreview ? 'button' : undefined} onClick={onPreview}
    aria-label={onPreview ? 'Enlarge QR preview' : undefined} aria-haspopup={onPreview ? 'dialog' : undefined}>
      {src && <img key={String(needsFraming)} src={src} width={size} height={size} alt={detail ? `QR code for ${qr.name}` : ''}
        crossOrigin={needsFraming ? 'anonymous' : undefined} loading={detail ? 'eager' : 'lazy'} decoding="async"
        onLoad={event => {
          if (needsFraming) {
            const framed = frameQrPreview(event.currentTarget)
            if (framed) {
              setFramedUrl(framed.toDataURL())
              if (saved) void saveQrDisplayPreview(qr, framed).catch(() => {})
              return
            }
          }
          setLoadedUrl(src)
        }} onError={() => {
          if (src === displayUrl) {
            forgetQrImageUrl(displayPath, src)
            setBrokenDisplayUrl(src)
          } else if (needsFraming && saved) setUnreadableUrl(src)
          else if (src === saved) {
            forgetQrImageUrl(qrPreviewPath(qr), saved)
            setBrokenUrl(saved)
          } else setRecreated('')
        }} />}
    </Surface>
  const download = detail && downloadUrl ? <a className="secondary-pill account-qr-download" href={downloadUrl} download={filename}>
      <ArrowDownToLine size={16} aria-hidden="true" /> Download PNG
    </a> : null
  return renderLayout ? renderLayout({ preview, download }) : <>{preview}{caption}{download}</>
}
